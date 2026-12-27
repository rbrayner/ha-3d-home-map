#!/usr/bin/env python3
"""Put one version of the original, NeonPlan 3D, on the branch `upstream`.

Usage: python3 import_upstream.py CHECKOUT

CHECKOUT is a clone of the original at the tag to import. Run a copy of this script from
outside the repo, because the branch `upstream` has only the original. The script changes the
files and does not commit. See docs/CHANGES_FROM_UPSTREAM.md.
"""

import json
from pathlib import Path
import re
import shutil
import subprocess
import sys

SOURCE = "https://github.com/Mastershort/neonplan3d"
SKIP = re.compile(
    r"^(\.github/|CLAUDE\.md$|ROADMAP\.md$|docs/images/|docs/anleitung\.md$|docs/release-|firmware/|site/"
    r"|tools/(?!fp3dpack\.py$)|scripts/|frontend/tutorials/|frontend/record-|frontend/screenshot\.mjs$"
    r"|custom_components/neonplan3d/frontend/[^/]+\.js$|custom_components/neonplan3d/frontend/lang/)"
)
MOVE = {
    "README.md": "docs/upstream/README.md",
    "CHANGELOG.md": "docs/upstream/CHANGELOG.md",
    "docs/manual.md": "docs/upstream/manual.md",
    ".gitignore": None,
}


def git(where: Path, *args: str) -> str:
    return subprocess.run(["git", *args], cwd=where, check=True, capture_output=True, text=True).stdout


def destination(name: str) -> str | None:
    """Give the path of a file of the original in this repo, or None when it stays out."""
    return None if SKIP.match(name) else MOVE.get(name, name)


def main(checkout: Path) -> int:
    here = Path.cwd()
    if git(here, "branch", "--show-current").strip() != "upstream" or git(here, "status", "--porcelain"):
        print("import: switch to a clean branch `upstream` first", file=sys.stderr)
        return 1
    if git(checkout, "status", "--porcelain", "--untracked-files=no"):
        print("import: the checkout of the original has changes", file=sys.stderr)
        return 1
    version = git(checkout, "describe", "--tags", "--exact-match").strip().removeprefix("v")
    commit = git(checkout, "rev-parse", "HEAD").strip()

    for name in git(here, "ls-files", "-z").split("\0"):
        if name:
            (here / name).unlink()
    count = 0
    for name in git(checkout, "ls-files", "-z").split("\0"):
        target = destination(name) if name else None
        if target:
            (here / target).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(checkout / name, here / target)
            count += 1
    (here / "upstream.json").write_text(
        json.dumps({"source": SOURCE, "version": version, "commit": commit}, indent=2) + "\n"
    )
    print(f"import: {count} files of {version} ({commit[:12]})")
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    sys.exit(main(Path(sys.argv[1]).resolve()))
