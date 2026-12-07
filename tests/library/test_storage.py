"""Tests for local personal library SQLite storage and streamed imports."""

from hashlib import sha256
import io
from pathlib import Path
import sqlite3

from pypdf import PdfWriter
import pytest

from src.library import (
    CoverSource,
    DocumentKind,
    DuplicateAction,
    ImportOutcomeStatus,
    LibraryStore,
    LibraryView,
    RagStatus,
    resolve_library_dir,
)


def _make_pdf_bytes(
    *,
    pages: int = 1,
    title: str | None = None,
    author: str | None = None,
    comment_padding_bytes: int = 0,
) -> bytes:
    writer = PdfWriter()
    for _ in range(pages):
        writer.add_blank_page(width=612, height=792)
    metadata: dict[str, str] = {}
    if title is not None:
        metadata["/Title"] = title
    if author is not None:
        metadata["/Author"] = author
    if metadata:
        writer.add_metadata(metadata)
    buffer = io.BytesIO()
    writer.write(buffer)
    if comment_padding_bytes > 0:
        buffer.write(b"\n%" + b"A" * comment_padding_bytes + b"\n")
    return buffer.getvalue()


def test_library_dir_rejects_paths_inside_git_repository() -> None:
    repo_root = Path(__file__).resolve().parents[2]
    with pytest.raises(ValueError, match="outside the Git repository"):
        resolve_library_dir(repo_root / "data" / "my-library")


def test_library_dir_uses_isolated_env_override(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    custom_dir = tmp_path / "isolated-library"
    monkeypatch.setenv("FREDL_LIBRARY_DIR", str(custom_dir))

    resolved = resolve_library_dir()

    assert resolved == custom_dir.resolve()
    assert resolved != (Path.home() / ".local/share/fredl/library").resolve()


def test_document_kind_suggestions_and_neutral_fallback(
    tmp_path: Path,
) -> None:
    store = LibraryStore(tmp_path / "lib")

    book_out = store.import_pdf_stream(
        "book.pdf",
        io.BytesIO(
            _make_pdf_bytes(
                pages=52, title="Systems Book", author="B. Author"
            )
        ),
    )
    long_unlabelled_out = store.import_pdf_stream(
        "scan-dump.pdf",
        io.BytesIO(_make_pdf_bytes(pages=52)),
    )
    paper_out = store.import_pdf_stream(
        "paper.pdf",
        io.BytesIO(
            _make_pdf_bytes(
                pages=12, title="A Short Study", author="A. Researcher"
            )
        ),
    )
    other_out = store.import_pdf_stream(
        "notes.pdf",
        io.BytesIO(_make_pdf_bytes(pages=8)),
    )

    assert book_out.document is not None
    assert book_out.document.document_kind is DocumentKind.BOOK
    assert book_out.document.cover_source is CoverSource.PDF_PAGE
    assert book_out.document.cover_page_number == 1

    assert long_unlabelled_out.document is not None
    assert long_unlabelled_out.document.document_kind is DocumentKind.OTHER

    assert paper_out.document is not None
    assert paper_out.document.document_kind is DocumentKind.PAPER

    assert other_out.document is not None
    assert other_out.document.document_kind is DocumentKind.OTHER
    assert other_out.document.title == "notes"

    assert len(store.list_documents(view=LibraryView.BOOKS)) == 1
    assert len(store.list_documents(view=LibraryView.PAPERS)) == 1
    assert len(store.list_documents(view=LibraryView.OTHER)) == 2


def test_persistence_across_store_restarts_and_stable_identity(
    tmp_path: Path,
) -> None:
    library_dir = tmp_path / "lib"
    pdf_bytes = _make_pdf_bytes(
        pages=3,
        title="Attention Is All You Need",
        author="Vaswani; Shazeer",
    )

    store_one = LibraryStore(library_dir)
    outcome = store_one.import_pdf_stream(
        r"C:\Users\maria\Downloads\paper.pdf",
        io.BytesIO(pdf_bytes),
    )

    assert outcome.status is ImportOutcomeStatus.IMPORTED
    assert outcome.document is not None
    doc_id = outcome.document.id
    assert outcome.document.original_filename == "paper.pdf"
    assert outcome.document.title == "Attention Is All You Need"
    assert outcome.document.authors == ("Vaswani", "Shazeer")
    assert outcome.document.document_kind is DocumentKind.PAPER
    assert outcome.document.cover_source is CoverSource.GENERATED_CARD
    assert outcome.document.rag_status is RagStatus.NOT_INDEXED

    store_two = LibraryStore(library_dir)
    reloaded = store_two.get_document(doc_id)

    assert reloaded == outcome.document
    stored_path = store_two.get_document_file_path(doc_id)
    assert stored_path.read_bytes() == pdf_bytes
    assert reloaded.pdf_sha256 == sha256(pdf_bytes).hexdigest()


def test_duplicate_filename_warning_skip_and_independent_copy(
    tmp_path: Path,
) -> None:
    store = LibraryStore(tmp_path / "lib")
    first_pdf = _make_pdf_bytes(pages=2, title="First")
    second_pdf = _make_pdf_bytes(pages=4, title="Second")

    first = store.import_pdf_stream("manual.pdf", io.BytesIO(first_pdf))
    assert first.status is ImportOutcomeStatus.IMPORTED
    assert first.document is not None

    warning = store.import_pdf_stream("manual.pdf", io.BytesIO(second_pdf))
    assert warning.status is ImportOutcomeStatus.DUPLICATE_WARNING
    assert warning.document is None
    assert warning.existing_document_ids == (first.document.id,)
    assert len(store.list_documents()) == 1

    skipped = store.import_pdf_stream(
        "manual.pdf",
        io.BytesIO(second_pdf),
        duplicate_action=DuplicateAction.SKIP,
    )
    assert skipped.status is ImportOutcomeStatus.SKIPPED_DUPLICATE
    assert skipped.document is None
    assert skipped.existing_document_ids == (first.document.id,)
    assert len(store.list_documents()) == 1

    copy_out = store.import_pdf_stream(
        "manual.pdf",
        io.BytesIO(second_pdf),
        duplicate_action=DuplicateAction.IMPORT_COPY,
    )
    assert copy_out.status is ImportOutcomeStatus.IMPORTED
    assert copy_out.document is not None
    assert copy_out.document.id != first.document.id
    assert len(store.list_documents()) == 2


def test_invalid_pdf_cleanup_leaves_no_orphans_or_db_rows(
    tmp_path: Path,
) -> None:
    library_dir = tmp_path / "lib"
    store = LibraryStore(library_dir)

    empty_out = store.import_pdf_stream("empty.pdf", io.BytesIO(b""))
    corrupt_out = store.import_pdf_stream(
        "corrupt.pdf", io.BytesIO(b"%PDF-1.4\nnot-really-a-pdf")
    )

    assert empty_out.status is ImportOutcomeStatus.INVALID_PDF
    assert corrupt_out.status is ImportOutcomeStatus.INVALID_PDF
    assert store.list_documents() == ()
    assert list((library_dir / "documents").iterdir()) == []

    with sqlite3.connect(store.db_path) as connection:
        count = connection.execute("SELECT COUNT(*) FROM documents").fetchone()
    assert count == (0,)


def test_batch_import_partial_success(tmp_path: Path) -> None:
    store = LibraryStore(tmp_path / "lib")
    valid_a = _make_pdf_bytes(pages=2, title="Valid A")
    valid_b = _make_pdf_bytes(pages=3, title="Valid B")

    result = store.import_pdf_batch(
        [
            ("valid-a.pdf", io.BytesIO(valid_a)),
            ("broken.pdf", io.BytesIO(b"not a pdf")),
            ("valid-b.pdf", io.BytesIO(valid_b)),
        ]
    )

    assert [item.status for item in result.outcomes] == [
        ImportOutcomeStatus.IMPORTED,
        ImportOutcomeStatus.INVALID_PDF,
        ImportOutcomeStatus.IMPORTED,
    ]
    assert len(store.list_documents()) == 2


def test_large_pdf_exceeding_10mib_is_imported_and_preserved(
    tmp_path: Path,
) -> None:
    store = LibraryStore(tmp_path / "lib")
    large_pdf = _make_pdf_bytes(
        pages=2,
        title="Large Scientific Monograph",
        comment_padding_bytes=11 * 1024 * 1024,
    )
    assert len(large_pdf) > 10 * 1024 * 1024

    outcome = store.import_pdf_stream("large.pdf", io.BytesIO(large_pdf))

    assert outcome.status is ImportOutcomeStatus.IMPORTED
    assert outcome.document is not None
    assert outcome.document.file_size_bytes == len(large_pdf)
    stored_path = store.get_document_file_path(outcome.document.id)
    assert stored_path.read_bytes() == large_pdf


def test_unsafe_document_ids_are_rejected(tmp_path: Path) -> None:
    store = LibraryStore(tmp_path / "lib")

    with pytest.raises(ValueError):
        store.get_document("../secret")

    with pytest.raises(ValueError):
        store.get_document_file_path("../../etc/passwd")
