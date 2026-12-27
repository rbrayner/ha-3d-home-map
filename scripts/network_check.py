#!/usr/bin/env python3
"""Refuse the address of another host in the source and in the built files.

The map must work with no internet. A link that a person must select, for example the page of
the original, is allowed only when its exact address is in ALLOWED.
"""

from pathlib import Path
import re
import sys

URL = re.compile(r"""(?:https?|wss?):\\?/\\?/[A-Za-z0-9.-]+\.[A-Za-z]{2,}[^\s"'`<>)\\]*""")
VENDOR = re.compile(
    r"api\.mastershort|mastershort\.de/wp-json|np-previews|/telemetry/|overpass-api|overpass\.kumi", re.IGNORECASE
)
ALLOWED = {
    "https://github.com/Mastershort/neonplan3d",  # the credit
    "https://github.com/rbrayner/ha-3d-home-map",
    "https://github.com/rbrayner/ha-3d-home-map/issues",
    "https://www.openstreetmap.org/copyright",  # the credit for the data of a map in a plan
    "https://jcgt.org/published/0007/04/01",  # the source of a formula, in a comment
    "http://www.w3.org/2000/svg",  # names of standards, not addresses to open
    "http://www.w3.org/1999/xhtml",
    "http://www.w3.org/1999/xlink",
    "http://www.w3.org/1998/Math/MathML",
}
PLACES = ("custom_components/neonplan3d", "frontend/src")
KINDS = {".py", ".js", ".ts", ".json", ".html", ".css", ".yaml"}


def problems(text: str) -> list[str]:
    urls = [url.rstrip(".,;:/") for url in URL.findall(text)]
    return [url for url in urls if url not in ALLOWED] + [m.group(0) for m in VENDOR.finditer(URL.sub("", text))]


def files(root: Path) -> list[Path]:
    return [
        path
        for place in PLACES
        for path in sorted((root / place).rglob("*"))
        if path.suffix in KINDS and not path.name.endswith(".test.ts")
    ]


def main(root: Path) -> int:
    found = files(root)
    bad = [(path, item) for path in found for item in problems(path.read_text())]
    for path, item in bad:
        print(f"network: {path.relative_to(root)}: {item[:120]}", file=sys.stderr)
    print(f"network: {len(found)} files, {len(bad)} problems")
    return 1 if bad or not found else 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]) if len(sys.argv) > 1 else Path.cwd()))
