"""SQLite and local filesystem persistence for the personal library."""

from collections.abc import Iterable
from datetime import datetime, timezone
from hashlib import sha256
import json
import os
from pathlib import Path
import sqlite3
from typing import BinaryIO
import uuid

from pypdf.errors import PdfReadError

from src.ingestion.pdf.metadata import PdfBookIdentity, read_pdf_identity
from src.library.models import (
    BatchImportResult,
    CoverSource,
    DocumentKind,
    DuplicateAction,
    ImportFileOutcome,
    ImportOutcomeStatus,
    LibraryDocument,
    LibraryView,
    RagStatus,
)

DEFAULT_LIBRARY_SUBDIR = Path(".local/share/fredl/library")
LIBRARY_DIR_ENV_VAR = "FREDL_LIBRARY_DIR"
_STREAM_CHUNK_BYTES = 64 * 1024
_BOOK_MIN_PAGES = 50
_PAPER_MAX_PAGES = 45


def _require_outside_git_repository(path: Path) -> Path:
    for candidate in (path, *path.parents):
        if (candidate / ".git").exists():
            raise ValueError(
                "Library directory must be outside the Git repository"
            )
    return path


def resolve_library_dir(explicit_dir: Path | None = None) -> Path:
    """Resolve the local library directory outside the Git repository."""
    if explicit_dir is not None:
        resolved = explicit_dir.expanduser().resolve()
        return _require_outside_git_repository(resolved)
    env_value = os.environ.get(LIBRARY_DIR_ENV_VAR)
    if env_value is not None and env_value.strip():
        resolved = Path(env_value).expanduser().resolve()
        return _require_outside_git_repository(resolved)
    return _require_outside_git_repository(
        (Path.home() / DEFAULT_LIBRARY_SUBDIR).resolve()
    )


def sanitize_filename(raw_filename: str) -> str:
    """Keep only the basename for display, discarding any OS path."""
    normalized = raw_filename.replace("\\", "/").strip()
    basename = normalized.rsplit("/", maxsplit=1)[-1].strip()
    if not basename or basename in {".", ".."}:
        raise ValueError("Filename must not be empty")
    return basename


def suggest_document_kind(identity: PdfBookIdentity) -> DocumentKind:
    """Suggest a document kind using metadata and page count together."""
    has_bibliographic_identity = (
        identity.title is not None and identity.author is not None
    )
    if identity.page_count >= _BOOK_MIN_PAGES and has_bibliographic_identity:
        return DocumentKind.BOOK
    if (
        1 <= identity.page_count <= _PAPER_MAX_PAGES
        and has_bibliographic_identity
    ):
        return DocumentKind.PAPER
    return DocumentKind.OTHER


def _default_cover_for_kind(
    kind: DocumentKind,
) -> tuple[CoverSource, int | None]:
    if kind is DocumentKind.BOOK:
        return CoverSource.PDF_PAGE, 1
    return CoverSource.GENERATED_CARD, None


def _utc_now_iso() -> str:
    return (
        datetime.now(timezone.utc)
        .isoformat(timespec="milliseconds")
        .replace("+00:00", "Z")
    )


def _validate_document_id(document_id: str) -> str:
    try:
        parsed = uuid.UUID(document_id, version=4)
    except ValueError as error:
        raise ValueError("Invalid document identifier") from error
    if str(parsed) != document_id:
        raise ValueError("Invalid document identifier")
    return document_id


def _split_authors(raw_author: str | None) -> tuple[str, ...]:
    if raw_author is None or not raw_author.strip():
        return ()
    if ";" in raw_author:
        parts = [part.strip() for part in raw_author.split(";")]
    elif "," in raw_author and " and " not in raw_author.lower():
        parts = [part.strip() for part in raw_author.split(",")]
    else:
        parts = [raw_author.strip()]
    return tuple(part for part in parts if part)


def _title_from_filename(filename: str) -> str:
    stem = Path(filename).stem.strip()
    return stem or filename


class LibraryStore:
    """Manage local PDF files, covers, and SQLite metadata records."""

    def __init__(self, library_dir: Path | None = None) -> None:
        """Initialise directory layout and SQLite schema."""
        self._root = resolve_library_dir(library_dir)
        self._documents_dir = self._root / "documents"
        self._covers_dir = self._root / "covers"
        self._indexes_dir = self._root / "indexes"
        self._db_path = self._root / "library.sqlite"

        self._documents_dir.mkdir(parents=True, exist_ok=True)
        self._covers_dir.mkdir(parents=True, exist_ok=True)
        self._indexes_dir.mkdir(parents=True, exist_ok=True)
        self._init_db()

    @property
    def root(self) -> Path:
        """Return the resolved library root directory."""
        return self._root

    @property
    def db_path(self) -> Path:
        """Return the SQLite database file path."""
        return self._db_path

    def _connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self._db_path)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        return connection

    def _init_db(self) -> None:
        with self._connect() as connection:
            connection.execute("PRAGMA journal_mode = WAL")
            connection.executescript(
                """
                CREATE TABLE IF NOT EXISTS documents (
                    id TEXT PRIMARY KEY,
                    document_kind TEXT NOT NULL
                        CHECK (document_kind IN ('book', 'paper', 'other')),
                    title TEXT NOT NULL,
                    authors TEXT NOT NULL DEFAULT '[]',
                    year INTEGER,
                    venue TEXT,
                    publisher TEXT,
                    topic_key TEXT,
                    original_filename TEXT NOT NULL,
                    pdf_sha256 TEXT NOT NULL,
                    file_size_bytes INTEGER NOT NULL,
                    page_count INTEGER NOT NULL,
                    is_favourite INTEGER NOT NULL DEFAULT 0
                        CHECK (is_favourite IN (0, 1)),
                    cover_source TEXT NOT NULL
                        CHECK (cover_source IN (
                            'pdf_page', 'custom_image', 'generated_card'
                        )),
                    cover_page_number INTEGER,
                    cover_asset_path TEXT,
                    reading_start_page INTEGER NOT NULL DEFAULT 1,
                    last_read_page INTEGER,
                    last_opened_at TEXT,
                    rag_status TEXT NOT NULL DEFAULT 'not_indexed'
                        CHECK (rag_status IN (
                            'not_indexed', 'indexing', 'indexed', 'failed'
                        )),
                    rag_indexed_sha256 TEXT,
                    rag_error TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_documents_filename
                    ON documents (original_filename);
                CREATE INDEX IF NOT EXISTS idx_documents_kind
                    ON documents (document_kind);
                CREATE INDEX IF NOT EXISTS idx_documents_last_opened
                    ON documents (last_opened_at);

                CREATE TABLE IF NOT EXISTS folders (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    parent_id TEXT REFERENCES folders(id),
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS document_folders (
                    document_id TEXT NOT NULL
                        REFERENCES documents(id) ON DELETE CASCADE,
                    folder_id TEXT NOT NULL
                        REFERENCES folders(id) ON DELETE CASCADE,
                    PRIMARY KEY (document_id, folder_id)
                );
                """
            )

    def find_ids_by_filename(self, filename: str) -> tuple[str, ...]:
        """Return existing document IDs sharing the sanitized filename."""
        safe_name = sanitize_filename(filename)
        with self._connect() as connection:
            rows = connection.execute(
                "SELECT id FROM documents WHERE original_filename = ? "
                "ORDER BY created_at ASC",
                (safe_name,),
            ).fetchall()
        return tuple(str(row["id"]) for row in rows)

    def import_pdf_stream(
        self,
        raw_filename: str,
        stream: BinaryIO,
        *,
        duplicate_action: DuplicateAction = DuplicateAction.WARN,
    ) -> ImportFileOutcome:
        """Stream one PDF to disk, validate it, and persist its metadata."""
        try:
            filename = sanitize_filename(raw_filename)
        except ValueError as error:
            return ImportFileOutcome(
                filename=raw_filename,
                status=ImportOutcomeStatus.INVALID_PDF,
                error=str(error),
            )

        existing_ids = self.find_ids_by_filename(filename)
        if existing_ids:
            if duplicate_action is DuplicateAction.WARN:
                return ImportFileOutcome(
                    filename=filename,
                    status=ImportOutcomeStatus.DUPLICATE_WARNING,
                    existing_document_ids=existing_ids,
                )
            if duplicate_action is DuplicateAction.SKIP:
                return ImportFileOutcome(
                    filename=filename,
                    status=ImportOutcomeStatus.SKIPPED_DUPLICATE,
                    existing_document_ids=existing_ids,
                )

        document_id = str(uuid.uuid4())
        target_path = self._documents_dir / f"{document_id}.pdf"
        temp_path = self._documents_dir / f".{document_id}.pdf.tmp"

        try:
            file_size_bytes, pdf_sha256 = _write_stream_and_hash(
                stream, temp_path
            )
            if file_size_bytes == 0:
                raise ValueError("PDF file is empty")
            identity = read_pdf_identity(temp_path)
            if identity.page_count < 1:
                raise ValueError("PDF must contain at least one page")

            document_kind = suggest_document_kind(identity)
            cover_source, cover_page_number = _default_cover_for_kind(
                document_kind
            )
            title = identity.title or _title_from_filename(filename)
            authors = _split_authors(identity.author)
            now = _utc_now_iso()

            temp_path.replace(target_path)
            with self._connect() as connection:
                connection.execute(
                    """
                    INSERT INTO documents (
                        id, document_kind, title, authors, year, venue,
                        publisher, topic_key, original_filename, pdf_sha256,
                        file_size_bytes, page_count, is_favourite,
                        cover_source, cover_page_number, cover_asset_path,
                        reading_start_page, last_read_page, last_opened_at,
                        rag_status, rag_indexed_sha256, rag_error,
                        created_at, updated_at
                    ) VALUES (
                        ?, ?, ?, ?, NULL, NULL,
                        NULL, NULL, ?, ?,
                        ?, ?, 0,
                        ?, ?, NULL,
                        1, NULL, NULL,
                        ?, NULL, NULL,
                        ?, ?
                    )
                    """,
                    (
                        document_id,
                        document_kind.value,
                        title,
                        json.dumps(list(authors)),
                        filename,
                        pdf_sha256,
                        file_size_bytes,
                        identity.page_count,
                        cover_source.value,
                        cover_page_number,
                        RagStatus.NOT_INDEXED.value,
                        now,
                        now,
                    ),
                )
        except (OSError, PdfReadError, ValueError, sqlite3.Error) as error:
            target_path.unlink(missing_ok=True)
            return ImportFileOutcome(
                filename=filename,
                status=ImportOutcomeStatus.INVALID_PDF,
                error=f"Invalid PDF: {error}",
            )
        finally:
            temp_path.unlink(missing_ok=True)

        created = self.get_document(document_id)
        return ImportFileOutcome(
            filename=filename,
            status=ImportOutcomeStatus.IMPORTED,
            document=created,
        )

    def import_pdf_batch(
        self,
        items: Iterable[tuple[str, BinaryIO]],
        *,
        duplicate_action: DuplicateAction = DuplicateAction.WARN,
        keep_duplicate_filenames: frozenset[str] = frozenset(),
        skip_duplicate_filenames: frozenset[str] = frozenset(),
    ) -> BatchImportResult:
        """Import multiple PDFs independently with partial success."""
        outcomes: list[ImportFileOutcome] = []
        for raw_filename, stream in items:
            try:
                safe_name = sanitize_filename(raw_filename)
            except ValueError:
                safe_name = raw_filename
            if safe_name in keep_duplicate_filenames:
                action = DuplicateAction.IMPORT_COPY
            elif safe_name in skip_duplicate_filenames:
                action = DuplicateAction.SKIP
            else:
                action = duplicate_action
            outcomes.append(
                self.import_pdf_stream(
                    raw_filename,
                    stream,
                    duplicate_action=action,
                )
            )
        return BatchImportResult(outcomes=tuple(outcomes))

    def get_document(self, document_id: str) -> LibraryDocument | None:
        """Fetch one document by its persistent ID, or None if missing."""
        safe_id = _validate_document_id(document_id)
        with self._connect() as connection:
            row = connection.execute(
                "SELECT * FROM documents WHERE id = ?",
                (safe_id,),
            ).fetchone()
            if row is None:
                return None
            folder_ids = self._fetch_folder_ids(connection, safe_id)
        return _row_to_document(row, folder_ids)

    def list_documents(
        self,
        *,
        view: LibraryView = LibraryView.ALL,
        query: str | None = None,
    ) -> tuple[LibraryDocument, ...]:
        """List library documents filtered by automatic view and query."""
        clauses: list[str] = []
        params: list[object] = []

        if view is LibraryView.BOOKS:
            clauses.append("document_kind = ?")
            params.append(DocumentKind.BOOK.value)
        elif view is LibraryView.PAPERS:
            clauses.append("document_kind = ?")
            params.append(DocumentKind.PAPER.value)
        elif view is LibraryView.OTHER:
            clauses.append("document_kind = ?")
            params.append(DocumentKind.OTHER.value)
        elif view is LibraryView.FAVOURITES:
            clauses.append("is_favourite = 1")
        elif view is LibraryView.RECENT:
            clauses.append("last_opened_at IS NOT NULL")

        if query is not None and query.strip():
            like = f"%{query.strip()}%"
            clauses.append(
                "(title LIKE ? OR authors LIKE ? OR original_filename LIKE ?)"
            )
            params.extend((like, like, like))

        where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        order_sql = (
            "ORDER BY last_opened_at DESC, created_at DESC"
            if view is LibraryView.RECENT
            else "ORDER BY created_at DESC, id ASC"
        )

        with self._connect() as connection:
            rows = connection.execute(
                f"SELECT * FROM documents {where_sql} {order_sql}",
                params,
            ).fetchall()
            folder_map = self._fetch_all_folder_ids(connection)

        return tuple(
            _row_to_document(row, folder_map.get(str(row["id"]), ()))
            for row in rows
        )

    def get_document_file_path(self, document_id: str) -> Path:
        """Return the verified local PDF path inside the library directory."""
        safe_id = _validate_document_id(document_id)
        resolved_docs_dir = self._documents_dir.resolve(strict=True)
        candidate = (resolved_docs_dir / f"{safe_id}.pdf").resolve(strict=True)
        try:
            candidate.relative_to(resolved_docs_dir)
        except ValueError as error:
            raise ValueError(
                "Document path escapes library directory"
            ) from error
        return candidate

    def _fetch_folder_ids(
        self,
        connection: sqlite3.Connection,
        document_id: str,
    ) -> tuple[str, ...]:
        rows = connection.execute(
            "SELECT folder_id FROM document_folders "
            "WHERE document_id = ? ORDER BY folder_id ASC",
            (document_id,),
        ).fetchall()
        return tuple(str(row["folder_id"]) for row in rows)

    def _fetch_all_folder_ids(
        self,
        connection: sqlite3.Connection,
    ) -> dict[str, tuple[str, ...]]:
        rows = connection.execute(
            "SELECT document_id, folder_id FROM document_folders "
            "ORDER BY folder_id ASC"
        ).fetchall()
        grouped: dict[str, list[str]] = {}
        for row in rows:
            grouped.setdefault(str(row["document_id"]), []).append(
                str(row["folder_id"])
            )
        return {doc_id: tuple(ids) for doc_id, ids in grouped.items()}


def _write_stream_and_hash(
    stream: BinaryIO,
    destination: Path,
) -> tuple[int, str]:
    total_bytes = 0
    digest = sha256()
    with destination.open("wb") as handle:
        while True:
            chunk = stream.read(_STREAM_CHUNK_BYTES)
            if not chunk:
                break
            handle.write(chunk)
            digest.update(chunk)
            total_bytes += len(chunk)
    return total_bytes, digest.hexdigest()


def _row_to_document(
    row: sqlite3.Row,
    folder_ids: tuple[str, ...],
) -> LibraryDocument:
    raw_authors = json.loads(str(row["authors"]))
    authors = tuple(str(item) for item in raw_authors)
    return LibraryDocument(
        id=str(row["id"]),
        document_kind=DocumentKind(str(row["document_kind"])),
        title=str(row["title"]),
        authors=authors,
        year=int(row["year"]) if row["year"] is not None else None,
        venue=str(row["venue"]) if row["venue"] is not None else None,
        publisher=(
            str(row["publisher"]) if row["publisher"] is not None else None
        ),
        topic_key=(
            str(row["topic_key"]) if row["topic_key"] is not None else None
        ),
        original_filename=str(row["original_filename"]),
        pdf_sha256=str(row["pdf_sha256"]),
        file_size_bytes=int(row["file_size_bytes"]),
        page_count=int(row["page_count"]),
        is_favourite=bool(row["is_favourite"]),
        cover_source=CoverSource(str(row["cover_source"])),
        cover_page_number=(
            int(row["cover_page_number"])
            if row["cover_page_number"] is not None
            else None
        ),
        cover_asset_path=(
            str(row["cover_asset_path"])
            if row["cover_asset_path"] is not None
            else None
        ),
        reading_start_page=int(row["reading_start_page"]),
        last_read_page=(
            int(row["last_read_page"])
            if row["last_read_page"] is not None
            else None
        ),
        last_opened_at=(
            str(row["last_opened_at"])
            if row["last_opened_at"] is not None
            else None
        ),
        rag_status=RagStatus(str(row["rag_status"])),
        rag_indexed_sha256=(
            str(row["rag_indexed_sha256"])
            if row["rag_indexed_sha256"] is not None
            else None
        ),
        rag_error=(
            str(row["rag_error"]) if row["rag_error"] is not None else None
        ),
        folder_ids=folder_ids,
        created_at=str(row["created_at"]),
        updated_at=str(row["updated_at"]),
    )
