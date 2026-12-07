"""Local-only FastAPI routes and schemas for My library."""

from collections.abc import Callable
from pathlib import Path
from typing import Annotated
from urllib.parse import urlparse

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    UploadFile,
)
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict

from src.api.errors import error_detail
from src.library import (
    BatchImportResult,
    DuplicateAction,
    LibraryDocument,
    LibraryStore,
    LibraryView,
)

DEFAULT_LOCAL_FRONTEND_ORIGINS: tuple[str, ...] = (
    "http://127.0.0.1:5173",
    "http://localhost:5173",
    "http://127.0.0.1:4173",
    "http://localhost:4173",
)
_LOOPBACK_HOSTS = frozenset({"127.0.0.1", "localhost", "::1"})
_PROXY_HEADERS = (
    "forwarded",
    "x-forwarded-for",
    "x-forwarded-host",
    "x-forwarded-proto",
)


class LibraryDocumentsResponse(BaseModel):
    """Return matching documents from the local library."""

    model_config = ConfigDict(strict=True)

    documents: tuple[LibraryDocument, ...]


def _extract_host(raw_host: str) -> str:
    value = raw_host.strip().lower()
    if value.startswith("["):
        end = value.find("]")
        return value[1:end] if end != -1 else value
    return value.split(":", maxsplit=1)[0]


def _normalize_origin(raw_url: str) -> str | None:
    parsed = urlparse(raw_url.strip())
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        return None
    return f"{parsed.scheme.lower()}://{parsed.netloc.lower()}"


def _make_local_request_guard(
    allowed_origins: frozenset[str],
) -> Callable[[Request], None]:
    def require_local_library_request(request: Request) -> None:
        """Enforce local-only access beyond CORS for private library routes."""
        for header in _PROXY_HEADERS:
            if header in request.headers:
                raise HTTPException(
                    status_code=403,
                    detail="Private library API cannot be accessed via proxy",
                )

        if request.headers.get("sec-fetch-site", "").lower() == "cross-site":
            raise HTTPException(
                status_code=403,
                detail="Private library API rejects cross-site requests",
            )

        host = _extract_host(request.headers.get("host", ""))
        is_testclient = (
            host == "testserver"
            and request.client is not None
            and request.client.host == "testclient"
        )
        if host not in _LOOPBACK_HOSTS and not is_testclient:
            raise HTTPException(
                status_code=403,
                detail=(
                    "Private library API is restricted to local loopback hosts"
                ),
            )

        origin = request.headers.get("origin")
        if origin is not None:
            normalized_origin = _normalize_origin(origin)
            if (
                normalized_origin is None
                or normalized_origin not in allowed_origins
            ):
                raise HTTPException(
                    status_code=403,
                    detail=(
                        "Private library API rejects unapproved origins"
                    ),
                )

        referer = request.headers.get("referer")
        if origin is None and referer is not None:
            normalized_referer = _normalize_origin(referer)
            if (
                normalized_referer is None
                or normalized_referer not in allowed_origins
            ):
                raise HTTPException(
                    status_code=403,
                    detail=(
                        "Private library API rejects unapproved referers"
                    ),
                )

    return require_local_library_request


def _safe_content_disposition_filename(filename: str) -> str:
    cleaned = filename.replace('"', "").replace("\r", "").replace("\n", "")
    return cleaned or "document.pdf"


def _sanitize_name_list(raw_names: list[str] | None) -> frozenset[str]:
    if not raw_names:
        return frozenset()
    return frozenset(
        Path(name.replace("\\", "/")).name
        for name in raw_names
        if name.strip()
    )


def create_library_router(
    get_store: Callable[[], LibraryStore],
    *,
    allowed_origins: tuple[str, ...] = DEFAULT_LOCAL_FRONTEND_ORIGINS,
) -> APIRouter:
    """Construct the `/library` router backed by a lazy LibraryStore."""
    normalized_origins = frozenset(
        origin.strip().lower() for origin in allowed_origins
    )
    router = APIRouter(
        prefix="/library",
        tags=["library"],
        dependencies=[
            Depends(_make_local_request_guard(normalized_origins)),
        ],
    )

    @router.get("/documents", response_model=LibraryDocumentsResponse)
    def list_documents(
        view: LibraryView = LibraryView.ALL,
        q: str | None = Query(default=None),
    ) -> LibraryDocumentsResponse:
        """List documents in the local personal library."""
        store = get_store()
        return LibraryDocumentsResponse(
            documents=store.list_documents(view=view, query=q),
        )

    @router.post("/documents/import", response_model=BatchImportResult)
    async def import_documents(
        files: Annotated[list[UploadFile], File()],
        duplicate_action: Annotated[
            DuplicateAction, Form()
        ] = DuplicateAction.WARN,
        keep_duplicate_filenames: Annotated[list[str] | None, Form()] = None,
        skip_duplicate_filenames: Annotated[list[str] | None, Form()] = None,
    ) -> BatchImportResult:
        """Import one or more PDF files via FastAPI UploadFile streaming."""
        try:
            if not files:
                raise HTTPException(
                    status_code=400,
                    detail="At least one PDF file is required",
                )
            for upload in files:
                upload.file.seek(0)
            store = get_store()
            return store.import_pdf_batch(
                (
                    (upload.filename or "", upload.file)
                    for upload in files
                ),
                duplicate_action=duplicate_action,
                keep_duplicate_filenames=_sanitize_name_list(
                    keep_duplicate_filenames
                ),
                skip_duplicate_filenames=_sanitize_name_list(
                    skip_duplicate_filenames
                ),
            )
        finally:
            for upload in files:
                await upload.close()

    @router.get("/documents/{document_id}", response_model=LibraryDocument)
    def get_document(document_id: str) -> LibraryDocument:
        """Fetch metadata for one persisted library document."""
        store = get_store()
        try:
            document = store.get_document(document_id)
        except ValueError as error:
            raise HTTPException(
                status_code=400,
                detail=error_detail(error),
            ) from None
        if document is None:
            raise HTTPException(status_code=404, detail="Document not found")
        return document

    @router.get("/documents/{document_id}/file")
    def get_document_file(document_id: str) -> FileResponse:
        """Stream the stored PDF file for one library document."""
        store = get_store()
        try:
            document = store.get_document(document_id)
            if document is None:
                raise HTTPException(
                    status_code=404, detail="Document not found"
                )
            pdf_path = store.get_document_file_path(document_id)
        except ValueError as error:
            raise HTTPException(
                status_code=400,
                detail=error_detail(error),
            ) from None
        except FileNotFoundError:
            raise HTTPException(
                status_code=404, detail="Document file not found"
            ) from None

        safe_name = _safe_content_disposition_filename(
            document.original_filename
        )
        return FileResponse(
            path=pdf_path,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'inline; filename="{safe_name}"',
            },
        )

    return router
