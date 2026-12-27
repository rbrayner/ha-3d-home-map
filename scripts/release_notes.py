#!/usr/bin/env python3
"""Print the notes of a release from CHANGELOG.md. Refuse a tag that does not fit with the files.

Usage: release_notes.py <tag>. The tag of the version 4.3.1+home.1 is v4.3.1-home.1.
"""

import json
from pathlib import Path
import re
import sys

MANIFEST = "custom_components/neonplan3d/manifest.json"


def notes(root: Path, tag: str) -> str:
    version = json.loads((root / MANIFEST).read_text())["version"]
    original = json.loads((root / "upstream.json").read_text())["version"]
    if not re.fullmatch(re.escape(original) + r"\+home\.[1-9]\d*", version):
        raise ValueError(f"the version {version} is not {original}+home.<number>")
    if tag != f"v{version.replace('+', '-')}":
        raise ValueError(f"the tag {tag} is not for the version {version}")
    for section in (root / "CHANGELOG.md").read_text().split("\n## ")[1:]:
        title, _, text = section.partition("\n")
        if title.strip() == version and text.strip():
            return text.strip()
    raise ValueError(f"CHANGELOG.md has no text for {version}")


if __name__ == "__main__":
    try:
        print(notes(Path.cwd(), sys.argv[1]))
    except ValueError as error:
        sys.exit(f"release: {error}")
