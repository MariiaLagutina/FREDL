"""Write the invalid and damaged fixtures.

- empty.pdf: zero bytes.
- plain-text.pdf: one line of text with a .pdf name.
- random-bytes.pdf: 20,000 bytes from a seeded generator, so the file is the
  same on every run.
- truncated.pdf: the first 30 % of scientific-paper.pdf.
- broken-xref.pdf: scientific-paper.pdf with a wrong startxref offset and a
  corrupted first xref keyword; PDF.js is expected to reconstruct it.

Usage: python3 -I derived_files.py <directory containing scientific-paper.pdf>
"""

import random
import re
import sys
from pathlib import Path

RANDOM_SEED = 20261207


def main(directory: Path) -> None:
    paper = (directory / "scientific-paper.pdf").read_bytes()
    (directory / "empty.pdf").write_bytes(b"")
    (directory / "plain-text.pdf").write_bytes(
        b"This is plain text, not a PDF.\n"
    )
    (directory / "random-bytes.pdf").write_bytes(
        random.Random(RANDOM_SEED).randbytes(20000)
    )
    (directory / "truncated.pdf").write_bytes(paper[: len(paper) * 3 // 10])
    broken = re.sub(rb"startxref\s+\d+", b"startxref\n999999", paper)
    broken = broken.replace(b"xref\n", b"xrXf\n", 1)
    (directory / "broken-xref.pdf").write_bytes(broken)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
