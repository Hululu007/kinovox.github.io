#!/usr/bin/env python3
"""Validate the static Kinovox VOD calling contract."""

import re
import sys
from pathlib import Path

LEGACY_CALLS = (
    ("detail", re.compile(r"\bfunction\s+detail\s*\(\s*(?:ids|flag)\b")),
    ("play", re.compile(r"\bfunction\s+play\s*\(\s*flag\b")),
)
REQUIRED = {
    "home": re.compile(r"\b(?:async\s+)?(?:function\s+home|home\s*(?::|\())"),
    "detail": re.compile(r"\b(?:async\s+)?(?:function\s+detail|detail\s*(?::|\())"),
    "play": re.compile(r"\b(?:async\s+)?(?:function\s+play|play\s*(?::|\())"),
}


def check_file(path: Path) -> list[str]:
    text = path.read_text(encoding="utf-8")
    errors = []
    for name, pattern in REQUIRED.items():
        if not pattern.search(text):
            errors.append(f"{path}: missing {name}()")
    for name, pattern in LEGACY_CALLS:
        if pattern.search(text):
            errors.append(f"{path}: legacy positional {name}() signature")
    if re.search(r"\bvod_id\s*:", text) and "vodId" not in text:
        errors.append(f"{path}: returns legacy vod_id without Kinovox vodId")
    return errors


def main() -> int:
    roots = [Path(arg) for arg in sys.argv[1:]] or [Path("scripts"), Path("av/scripts")]
    files = [path for root in roots for path in (root.rglob("*.js") if root.is_dir() else [root])]
    errors = [error for path in files if path.is_file() for error in check_file(path)]
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print(f"[OK] {len(files)} script(s) use the Kinovox VOD contract")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
