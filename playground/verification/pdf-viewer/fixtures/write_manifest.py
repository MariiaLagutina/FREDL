"""Write manifest.json for a generated fixture directory.

The manifest records the tool versions and the SHA-256 of every file, so a
verification report can name the exact fixtures it used. Usage:
    python3 -I write_manifest.py <fixture directory> [name=version ...]
"""

import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path


def main(directory: Path, tools: list[str]) -> None:
    files = {
        path.name: {
            "bytes": path.stat().st_size,
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        }
        for path in sorted(directory.iterdir())
        if path.is_file() and path.name != "manifest.json"
    }
    manifest = {
        "generated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "tools": dict(tool.split("=", 1) for tool in tools),
        "files": files,
    }
    (directory / "manifest.json").write_text(
        json.dumps(manifest, indent=2) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    main(Path(sys.argv[1]), sys.argv[2:])
