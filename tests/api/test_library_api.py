"""Tests for the local-only FastAPI My library endpoints."""

import io
from pathlib import Path

from fastapi.testclient import TestClient
from pypdf import PdfWriter

from src.api import create_app


def _make_pdf_bytes(title: str = "Sample PDF", pages: int = 2) -> bytes:
    writer = PdfWriter()
    for _ in range(pages):
        writer.add_blank_page(width=612, height=792)
    writer.add_metadata({"/Title": title, "/Author": "A. Author"})
    buffer = io.BytesIO()
    writer.write(buffer)
    return buffer.getvalue()


def _client(tmp_path: Path) -> TestClient:
    app = create_app(
        library_dir=tmp_path / "isolated-library",
        enable_search=False,
        enable_library=True,
    )
    return TestClient(app)


def test_library_import_list_and_pdf_retrieval(tmp_path: Path) -> None:
    client = _client(tmp_path)
    pdf_a = _make_pdf_bytes(title="Paper One", pages=3)

    import_resp = client.post(
        "/library/documents/import",
        files=[("files", ("paper-one.pdf", pdf_a, "application/pdf"))],
    )
    assert import_resp.status_code == 200
    outcomes = import_resp.json()["outcomes"]
    assert len(outcomes) == 1
    assert outcomes[0]["status"] == "imported"
    doc = outcomes[0]["document"]
    doc_id = doc["id"]

    list_resp = client.get("/library/documents")
    assert list_resp.status_code == 200
    assert [item["id"] for item in list_resp.json()["documents"]] == [doc_id]

    detail_resp = client.get(f"/library/documents/{doc_id}")
    assert detail_resp.status_code == 200
    assert detail_resp.json()["title"] == "Paper One"

    file_resp = client.get(f"/library/documents/{doc_id}/file")
    assert file_resp.status_code == 200
    assert file_resp.headers["content-type"] == "application/pdf"
    assert file_resp.content == pdf_a


def test_library_batch_import_partial_success_and_duplicates(
    tmp_path: Path,
) -> None:
    client = _client(tmp_path)
    pdf_valid = _make_pdf_bytes(title="Valid Paper")

    first = client.post(
        "/library/documents/import",
        files=[
            ("files", ("dup.pdf", pdf_valid, "application/pdf")),
            ("files", ("corrupt.pdf", b"bad-pdf", "application/pdf")),
        ],
    )
    assert first.status_code == 200
    assert [o["status"] for o in first.json()["outcomes"]] == [
        "imported",
        "invalid_pdf",
    ]

    second = client.post(
        "/library/documents/import",
        files=[("files", ("dup.pdf", pdf_valid, "application/pdf"))],
    )
    assert second.status_code == 200
    assert second.json()["outcomes"][0]["status"] == "duplicate_warning"

    skipped = client.post(
        "/library/documents/import",
        data={"skip_duplicate_filenames": ["dup.pdf"]},
        files=[("files", ("dup.pdf", pdf_valid, "application/pdf"))],
    )
    assert skipped.status_code == 200
    assert skipped.json()["outcomes"][0]["status"] == "skipped_duplicate"
    assert len(client.get("/library/documents").json()["documents"]) == 1

    kept_copy = client.post(
        "/library/documents/import",
        data={"keep_duplicate_filenames": ["dup.pdf"]},
        files=[("files", ("dup.pdf", pdf_valid, "application/pdf"))],
    )
    assert kept_copy.status_code == 200
    assert kept_copy.json()["outcomes"][0]["status"] == "imported"
    assert len(client.get("/library/documents").json()["documents"]) == 2


def test_library_api_enforces_local_only_boundaries(tmp_path: Path) -> None:
    client = _client(tmp_path)
    pdf_valid = _make_pdf_bytes(title="Private Paper")

    bad_host = client.get(
        "/library/documents",
        headers={"Host": "fredl.example.com"},
    )
    assert bad_host.status_code == 403

    bad_origin = client.get(
        "/library/documents",
        headers={"Origin": "https://public.fredl.example"},
    )
    assert bad_origin.status_code == 403

    arbitrary_localhost_origin = client.get(
        "/library/documents",
        headers={"Origin": "http://localhost:9999"},
    )
    assert arbitrary_localhost_origin.status_code == 403

    cross_origin_post = client.post(
        "/library/documents/import",
        headers={
            "Host": "127.0.0.1:8000",
            "Origin": "https://public.fredl.example",
        },
        files=[("files", ("x.pdf", pdf_valid, "application/pdf"))],
    )
    assert cross_origin_post.status_code == 403
    assert client.get("/library/documents").json()["documents"] == []

    cross_site_fetch = client.post(
        "/library/documents/import",
        headers={
            "Host": "127.0.0.1:8000",
            "Sec-Fetch-Site": "cross-site",
        },
        files=[("files", ("x.pdf", pdf_valid, "application/pdf"))],
    )
    assert cross_site_fetch.status_code == 403

    bad_referer = client.get(
        "/library/documents",
        headers={"Referer": "https://public.fredl.example/library"},
    )
    assert bad_referer.status_code == 403

    proxied = client.get(
        "/library/documents",
        headers={"X-Forwarded-For": "203.0.113.10"},
    )
    assert proxied.status_code == 403

    local_origin = client.get(
        "/library/documents",
        headers={
            "Host": "127.0.0.1:8000",
            "Origin": "http://127.0.0.1:5173",
        },
    )
    assert local_origin.status_code == 200
    assert (
        local_origin.headers.get("access-control-allow-origin")
        == "http://127.0.0.1:5173"
    )


def test_default_app_disables_library_even_with_spoofed_loopback_host(
    tmp_path: Path,
) -> None:
    app = create_app(
        library_dir=tmp_path / "isolated-library",
        enable_search=False,
    )
    client = TestClient(app)

    get_resp = client.get(
        "/library/documents",
        headers={"Host": "127.0.0.1:8000"},
    )
    post_resp = client.post(
        "/library/documents/import",
        headers={"Host": "127.0.0.1:8000"},
        files=[("files", ("x.pdf", _make_pdf_bytes(), "application/pdf"))],
    )

    assert get_resp.status_code == 404
    assert post_resp.status_code == 404


def test_library_routes_disabled_when_not_loopback_bound(
    tmp_path: Path,
) -> None:
    app = create_app(
        library_dir=tmp_path / "isolated-library",
        enable_search=False,
        enable_library=False,
    )
    client = TestClient(app)

    response = client.get(
        "/library/documents",
        headers={"Host": "127.0.0.1:8000"},
    )

    assert response.status_code == 404
