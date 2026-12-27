#!/usr/bin/env python3
"""Compare this branch with the original, and with docs/CHANGES_FROM_UPSTREAM.md.

The document must name each file of the original that we changed or removed. A name in
backticks at the start of a list item is a file, or a directory when it ends with "/". A
name without a change is an error too, so the document stays correct.
"""

from pathlib import Path
import re
import subprocess
import sys

DOCUMENT = Path("docs/CHANGES_FROM_UPSTREAM.md")
ITEM = re.compile(r"^- ((?:`[^`]+`(?:,\s+)?)+)", re.MULTILINE)


def git(*args: str) -> str | None:
    run = subprocess.run(["git", *args], capture_output=True, text=True)
    return run.stdout if run.returncode == 0 else None


def covers(entry: str, name: str) -> bool:
    return name.startswith(entry) if entry.endswith("/") else name == entry


def main() -> int:
    original = next((ref for ref in ("upstream", "origin/upstream") if git("rev-parse", "--verify", "-q", ref)), None)
    if original is None:
        print("changes: the branch `upstream` is missing. Run: git fetch origin upstream", file=sys.stderr)
        return 1
    changed = [
        n
        for n in (git("diff", "--name-only", "--no-renames", "--diff-filter=MDT", "-z", original, "HEAD") or "").split(
            "\0"
        )
        if n
    ]
    entries = [e for item in ITEM.findall(DOCUMENT.read_text()) for e in re.findall(r"`([^`]+)`", item)]
    known = set((git("ls-tree", "-r", "--name-only", "-z", original) or "").split("\0"))
    ours = {e for e in entries if not any(covers(e, n) for n in known)}  # a new file of ours: free text

    missing = [n for n in changed if not any(covers(e, n) for e in entries)]
    old = [e for e in entries if e not in ours and not any(covers(e, n) for n in changed)]
    for name in missing:
        print(f"changes: {name} differs from the original, but {DOCUMENT} does not name it", file=sys.stderr)
    for entry in old:
        print(f"changes: {DOCUMENT} names {entry}, but it is equal to the original", file=sys.stderr)
    print(f"changes: {len(changed)} files differ from the original, {len(missing) + len(old)} problems")
    return 1 if missing or old else 0


if __name__ == "__main__":
    sys.exit(main())
