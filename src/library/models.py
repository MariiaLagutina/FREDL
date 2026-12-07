"""Domain and persistence models for the local personal library."""

from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class DocumentKind(str, Enum):
    """Classify a library document for presentation and organisation."""

    BOOK = "book"
    PAPER = "paper"
    OTHER = "other"


class CoverSource(str, Enum):
    """Describe how a document's cover is produced."""

    PDF_PAGE = "pdf_page"
    CUSTOM_IMAGE = "custom_image"
    GENERATED_CARD = "generated_card"


class RagStatus(str, Enum):
    """Track optional background RAG indexing state per document."""

    NOT_INDEXED = "not_indexed"
    INDEXING = "indexing"
    INDEXED = "indexed"
    FAILED = "failed"


class LibraryView(str, Enum):
    """Automatic library views computed from document records."""

    ALL = "all"
    BOOKS = "books"
    PAPERS = "papers"
    OTHER = "other"
    FAVOURITES = "favourites"
    RECENT = "recent"


class LibraryDocument(BaseModel):
    """Represent one persisted document in the user's personal library."""

    model_config = ConfigDict(frozen=True)

    id: str
    document_kind: DocumentKind
    title: str
    authors: tuple[str, ...] = ()
    year: int | None = None
    venue: str | None = None
    publisher: str | None = None
    topic_key: str | None = None
    original_filename: str
    pdf_sha256: str
    file_size_bytes: int = Field(ge=1)
    page_count: int = Field(ge=1)
    is_favourite: bool = False
    cover_source: CoverSource
    cover_page_number: int | None = None
    cover_asset_path: str | None = None
    reading_start_page: int = Field(default=1, ge=1)
    last_read_page: int | None = Field(default=None, ge=1)
    last_opened_at: str | None = None
    rag_status: RagStatus = RagStatus.NOT_INDEXED
    rag_indexed_sha256: str | None = None
    rag_error: str | None = None
    folder_ids: tuple[str, ...] = ()
    created_at: str
    updated_at: str


class LibraryFolder(BaseModel):
    """Represent one virtual folder in the personal library."""

    model_config = ConfigDict(frozen=True)

    id: str
    name: str
    parent_id: str | None = None
    created_at: str
    updated_at: str


class DuplicateAction(str, Enum):
    """Control how filename-based duplicates are handled during import."""

    WARN = "warn"
    SKIP = "skip"
    IMPORT_COPY = "import_copy"


class ImportOutcomeStatus(str, Enum):
    """Outcome for one file in a single or batch PDF import."""

    IMPORTED = "imported"
    DUPLICATE_WARNING = "duplicate_warning"
    SKIPPED_DUPLICATE = "skipped_duplicate"
    INVALID_PDF = "invalid_pdf"


class ImportFileOutcome(BaseModel):
    """Per-file outcome returned by single or batch PDF imports."""

    model_config = ConfigDict(frozen=True)

    filename: str
    status: ImportOutcomeStatus
    document: LibraryDocument | None = None
    existing_document_ids: tuple[str, ...] = ()
    error: str | None = None


class BatchImportResult(BaseModel):
    """Aggregate outcomes for a batch of imported PDF files."""

    model_config = ConfigDict(frozen=True)

    outcomes: tuple[ImportFileOutcome, ...]
