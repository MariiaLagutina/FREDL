"""Write small synthetic PDFs by hand, for features Chrome never produces.

- standard-fonts.pdf: non-embedded Helvetica, Times-Roman, Symbol and
  ZapfDingbats.
- cjk-cmap.pdf: a non-embedded CID font that needs a predefined CMap
  (UniJIS-UCS2-H).
- jpx-image.pdf: a JPEG 2000 (JPXDecode) image, decoded by the OpenJPEG
  WebAssembly module.
- link-actions.pdf: link annotations with every action kind the viewer must
  handle, and a JavaScript open action. Page 1 has eight labelled links:
    L1 URI https://example.org/synthetic-external  opens only on a click
    L2 URI javascript:                             gets no link
    L3 JavaScript action                           does not run
    L4 Launch action                               does not run
    L5 relative URI                                gets no link
    L6 URI mailto:                                 allowed protocol
    L7 GoTo page 2                                 internal link
    L8 URI file:                                   gets no link

All content is synthetic. Usage:
    python3 -I raw_pdfs.py <output directory> <python with Pillow>
"""

import io
import subprocess
import sys
from pathlib import Path

HEADER = b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n"


def write_pdf(path: Path, objects: list[bytes]) -> None:
    """Write objects[i] as object i + 1; object 1 must be the catalog."""
    out = io.BytesIO()
    out.write(HEADER)
    offsets = []
    for number, body in enumerate(objects, start=1):
        offsets.append(out.tell())
        out.write(f"{number} 0 obj\n".encode() + body + b"\nendobj\n")
    xref = out.tell()
    size = len(objects) + 1
    out.write(f"xref\n0 {size}\n0000000000 65535 f \n".encode())
    for offset in offsets:
        out.write(f"{offset:010d} 00000 n \n".encode())
    out.write(
        f"trailer\n<< /Size {size} /Root 1 0 R >>\n"
        f"startxref\n{xref}\n%%EOF\n".encode()
    )
    path.write_bytes(out.getvalue())


def stream(dictionary: str, data: bytes) -> bytes:
    """Return a stream object body with the given dictionary entries."""
    head = f"<< {dictionary} /Length {len(data)} >>\nstream\n".encode()
    return head + data + b"\nendstream"


def page_tree(resources: bytes) -> list[bytes]:
    """Catalog, page tree and one A4 page whose content is object 4."""
    return [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
        b"/Contents 4 0 R /Resources " + resources + b" >>",
    ]


STANDARD_FONTS_CONTENT = b"\n".join(
    [
        b"BT",
        b"/F1 20 Tf 56 780 Td (Non-embedded standard fonts) Tj",
        b"/F1 12 Tf 0 -36 Td "
        b"(Helvetica: The quick brown fox jumps over the lazy dog.) Tj",
        b"/F2 12 Tf 0 -24 Td "
        b"(Times-Roman: Let f be a continuous function on [a, b].) Tj",
        b"/F1 12 Tf 0 -36 Td (Symbol font, Greek letters and operators:) Tj",
        rb"/F3 18 Tf 0 -30 Td (a b g d e q l m p s f w W S P "
        rb"\362 \326 \245 \243 \263 \273 \271 \316 \307 \310) Tj",
        b"/F1 12 Tf 0 -36 Td (Equation drawn with Symbol glyphs:) Tj",
        rb"/F3 18 Tf 0 -30 Td (S) Tj /F2 10 Tf 0 -6 Td (i=1) Tj "
        rb"/F2 18 Tf 18 6 Td (x) Tj /F3 18 Tf 12 0 Td (\243 \326) Tj "
        rb"/F2 18 Tf 24 0 Td (n) Tj /F3 18 Tf 14 0 Td (s) Tj "
        rb"/F2 10 Tf 12 8 Td (2) Tj",
        b"/F1 12 Tf -80 -50 Td (ZapfDingbats:) Tj",
        b"/F4 18 Tf 0 -28 Td (3 4 5 6 7 8 l m n o) Tj",
        b"ET",
    ]
)


def standard_fonts(path: Path) -> None:
    """Text in the four standard fonts, none of them embedded."""
    write_pdf(
        path,
        page_tree(
            b"<< /Font << /F1 5 0 R /F2 6 0 R /F3 7 0 R /F4 8 0 R >> >>"
        )
        + [
            stream("", STANDARD_FONTS_CONTENT),
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica "
            b"/Encoding /WinAnsiEncoding >>",
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman "
            b"/Encoding /WinAnsiEncoding >>",
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Symbol >>",
            b"<< /Type /Font /Subtype /Type1 /BaseFont /ZapfDingbats >>",
        ],
    )


def cjk_cmap(path: Path) -> None:
    """Japanese text in a non-embedded CID font with a predefined CMap."""
    # "Theorem of mathematics" in UCS-2, shown through UniJIS-UCS2-H.
    hex_text = "数学の定理".encode("utf-16-be").hex().upper()
    content = (
        b"BT /F1 14 Tf 56 780 Td "
        b"(Predefined CMap test: non-embedded Japanese CID font) Tj ET\n"
        + f"BT /F2 28 Tf 56 720 Td <{hex_text}> Tj ET".encode()
    )
    write_pdf(
        path,
        page_tree(b"<< /Font << /F1 5 0 R /F2 6 0 R >> >>")
        + [
            stream("", content),
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
            b"<< /Type /Font /Subtype /Type0 /BaseFont /HeiseiMin-W3 "
            b"/Encoding /UniJIS-UCS2-H /DescendantFonts [7 0 R] >>",
            b"<< /Type /Font /Subtype /CIDFontType0 /BaseFont /HeiseiMin-W3 "
            b"/CIDSystemInfo << /Registry (Adobe) /Ordering (Japan1) "
            b"/Supplement 2 >> /FontDescriptor 8 0 R /DW 1000 >>",
            b"<< /Type /FontDescriptor /FontName /HeiseiMin-W3 /Flags 6 "
            b"/FontBBox [-123 -257 1001 910] /ItalicAngle 0 /Ascent 723 "
            b"/Descent -241 /CapHeight 709 /StemV 69 >>",
        ],
    )


# Runs in the Python that has Pillow, so this module does not import it.
JPEG2000_ENCODER = """
import io, sys
from PIL import Image, ImageDraw
im = Image.new('RGB', (600, 400), 'white')
d = ImageDraw.Draw(im)
for x in range(600):
    d.line([(x, 0), (x, 60)], fill=(x * 255 // 600, 80, 200))
d.rectangle([40, 100, 260, 340], outline=(20, 60, 120), width=6)
d.ellipse([320, 110, 560, 350], outline=(160, 30, 30), width=6)
d.line([(40, 380), (560, 380)], fill=(0, 0, 0), width=3)
buf = io.BytesIO()
im.save(buf, 'JPEG2000')
sys.stdout.buffer.write(buf.getvalue())
"""


def jpx_image(path: Path, python_with_pillow: str) -> None:
    """One 600 x 400 JPEG 2000 image, encoded by Pillow's OpenJPEG."""
    jp2 = subprocess.run(
        [python_with_pillow, "-I", "-c", JPEG2000_ENCODER],
        check=True,
        capture_output=True,
    ).stdout
    content = (
        b"BT /F1 14 Tf 56 790 Td (JPEG 2000 image \\(JPXDecode\\), "
        b"decoded by OpenJPEG WebAssembly) Tj ET\n"
        b"q 480 0 0 320 56 440 cm /Im1 Do Q"
    )
    write_pdf(
        path,
        page_tree(b"<< /Font << /F1 5 0 R >> /XObject << /Im1 6 0 R >> >>")
        + [
            stream("", content),
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
            stream(
                "/Type /XObject /Subtype /Image /Width 600 /Height 400 "
                "/Filter /JPXDecode",
                jp2,
            ),
        ],
    )


LINKS = [
    (
        "L1 external https link",
        "/A << /S /URI /URI (https://example.org/synthetic-external) >>",
    ),
    (
        "L2 javascript: URI",
        r"/A << /S /URI /URI (javascript:alert\('uri'\)) >>",
    ),
    (
        "L3 JavaScript action",
        r"/A << /S /JavaScript /JS (app.alert\('js'\);) >>",
    ),
    ("L4 Launch action", "/A << /S /Launch /F (synthetic-program) >>"),
    ("L5 relative URI", "/A << /S /URI /URI (relative/path.html) >>"),
    ("L6 mailto URI", "/A << /S /URI /URI (mailto:someone@example.org) >>"),
    ("L7 internal link to page 2", "/Dest [4 0 R /Fit]"),
    (
        "L8 file: URI",
        "/A << /S /URI /URI (file:///synthetic/not-a-real-file) >>",
    ),
]


def link_actions(path: Path) -> None:
    """Two pages; page 1 holds one link rectangle per entry of LINKS."""
    lines = [b"BT /F1 16 Tf 56 790 Td (Link action fixture) Tj ET"]
    annotations = []
    first_annotation = 7
    for index, (label, action) in enumerate(LINKS):
        y = 740 - index * 50
        lines.append(f"BT /F1 13 Tf 60 {y} Td ({label}) Tj ET".encode())
        lines.append(f"0 0 1 RG 56 {y - 8} 300 26 re S".encode())
        annotations.append(
            f"<< /Type /Annot /Subtype /Link /Rect [56 {y - 8} 356 {y + 18}] "
            f"/Border [0 0 0] {action} >>".encode()
        )
    annots = " ".join(
        f"{first_annotation + i} 0 R" for i in range(len(annotations))
    )
    page2 = (
        b"BT /F1 16 Tf 56 790 Td (Page 2: target of the internal link) Tj ET"
    )
    write_pdf(
        path,
        [
            b"<< /Type /Catalog /Pages 2 0 R /OpenAction "
            rb"<< /S /JavaScript /JS (app.alert\('open'\);) >> >>",
            b"<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
            b"/Contents 5 0 R /Resources << /Font << /F1 6 0 R >> >> "
            + f"/Annots [{annots}] >>".encode(),
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
            b"/Contents 15 0 R /Resources << /Font << /F1 6 0 R >> >> >>",
            stream("", b"\n".join(lines)),
            b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica "
            b"/Encoding /WinAnsiEncoding >>",
            *annotations,
            stream("", page2),
        ],
    )


if __name__ == "__main__":
    output = Path(sys.argv[1])
    standard_fonts(output / "standard-fonts.pdf")
    cjk_cmap(output / "cjk-cmap.pdf")
    jpx_image(output / "jpx-image.pdf", sys.argv[2])
    link_actions(output / "link-actions.pdf")
