#!/usr/bin/env bash
# Generates the synthetic PDF fixtures for the playground PDF viewer.
#
# Usage: ./generate.sh [output directory]   (default: out/fixtures)
#
# Needs Node.js with `npm ci` run in this directory, Google Chrome
# (CHROME_PATH, default /usr/bin/google-chrome), Ghostscript (gs), Python 3.10
# or later, and Pillow in .venv (see README.md; PILLOW_PYTHON overrides it).
# Linux only: it uses GNU realpath.
#
# All content is synthetic. Generated files must not be committed: inside the
# repository the output directory must be below out/, which Git ignores.
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
REPOSITORY=$(cd "$HERE/../../.." && pwd)
OUT=$(realpath -m "${1:-$HERE/out/fixtures}")
CHROME=${CHROME_PATH:-/usr/bin/google-chrome}
PILLOW_PYTHON=${PILLOW_PYTHON:-$HERE/.venv/bin/python}

case "$OUT/" in
  "$HERE/out/"*) ;;
  "$REPOSITORY/"*)
    echo "Refusing to write fixtures into the repository outside $HERE/out/." >&2
    exit 2
    ;;
esac
for tool in node gs python3 "$CHROME" "$PILLOW_PYTHON"; do
  command -v "$tool" > /dev/null || { echo "Missing tool: $tool" >&2; exit 2; }
done
[ -d "$HERE/node_modules/playwright-core" ] || { echo "Run npm ci in $HERE first." >&2; exit 2; }

mkdir -p "$OUT"
export CHROME_PATH=$CHROME

# Chrome prints the paper and the 1000-page document.
node "$HERE/fixtures/chrome_pdfs.mjs" "$OUT" paper
# A greyscale raster of page 1 becomes the image-only "scan".
gs -q -dSAFER -dNOPAUSE -dBATCH -sDEVICE=pnggray -r110 -dFirstPage=1 -dLastPage=1 \
  -sOutputFile="$OUT/scan-page.png" "$OUT/scientific-paper.pdf"
node "$HERE/fixtures/chrome_pdfs.mjs" "$OUT" scan
cp "$OUT/scan-page.png" "$OUT/figure.png"

# Hand-written PDFs: standard fonts, predefined CMap, JPEG 2000, link actions.
python3 -I "$HERE/fixtures/raw_pdfs.py" "$OUT" "$PILLOW_PYTHON"

# Ghostscript conversions of the paper. The flags make the CMYK file
# reproducible; the encrypted file depends on its random document ID.
gs -q -dSAFER -dNOPAUSE -dBATCH -sDEVICE=pdfwrite -dOmitInfoDate -dOmitID -dOmitXMP \
  -sColorConversionStrategy=CMYK -dProcessColorModel=/DeviceCMYK \
  -sOutputFile="$OUT/cmyk-figures.pdf" "$OUT/scientific-paper.pdf"
gs -q -dSAFER -dNOPAUSE -dBATCH -sDEVICE=pdfwrite \
  -sOwnerPassword=owner-synthetic -sUserPassword=user-synthetic -dEncryptionR=3 -dKeyLength=128 \
  -sOutputFile="$OUT/password-protected.pdf" "$OUT/scientific-paper.pdf"

# Empty, non-PDF, truncated and damaged files.
python3 -I "$HERE/fixtures/derived_files.py" "$OUT"

python3 -I "$HERE/fixtures/write_manifest.py" "$OUT" \
  "node=$(node --version)" \
  "chrome=$("$CHROME" --version)" \
  "playwright-core=$(node -p "require('$HERE/node_modules/playwright-core/package.json').version")" \
  "python=$(python3 --version)" \
  "pillow=$("$PILLOW_PYTHON" -I -c 'import PIL; print(PIL.__version__)')" \
  "ghostscript=$(gs --version)"

echo "Fixtures written to $OUT"
