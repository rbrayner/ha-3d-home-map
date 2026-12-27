#!/usr/bin/env python3
"""Refuse the address of another host in the source and in the built files.

It reads text, so code can still hide an address. `just test-browser` opens the map and looks at
its real requests.

The map must work with no internet. A link that a person must select, for example the page of
the original, is allowed only when its exact address is in ALLOWED.
"""

from pathlib import Path
import re
import sys

# Each address with a protocol, also when the host is a number, comes later ("https://" + host), or is a variable.
URL = re.compile(r"""\b(?:https?|wss?):\\?/\\?/[^\s"'`<>)\\]*""", re.IGNORECASE)
# An address without a protocol, in a text or in CSS: "//cdn.example.com/a.js".
NO_PROTOCOL = re.compile(r"""["'`(]\\?/\\?/(?:[\w-]+\.)+[a-z]{2,}[/"'`)?:]""", re.IGNORECASE)
VENDOR = re.compile(
    r"api\.mastershort|mastershort\.de/wp-json|np-previews|/telemetry/|overpass-api|overpass\.kumi", re.IGNORECASE
)
ALLOWED = {
    "https://github.com/Mastershort/neonplan3d",  # the credit
    "https://github.com/rbrayner/ha-3d-home-map",
    "https://github.com/rbrayner/ha-3d-home-map/issues",
    "https://github.com/rbrayner/ha-3d-home-map/blob/main/docs/robot.md",
    "https://…",  # the hint in an empty field
    "https://www.openstreetmap.org/copyright",  # the credit for the data of a map in a plan
    "https://jcgt.org/published/0007/04/01",  # the source of a formula, in a comment
    "http://www.w3.org/2000/svg",  # names of standards, not addresses to open
    "http://www.w3.org/1999/xhtml",
    "http://www.w3.org/1999/xlink",
    "http://www.w3.org/1998/Math/MathML",
}
# A protocol alone can be the start of an address that the code makes. These files only name it in a text or compare it.
# A built file can have it too, because its source is in the check.
PROTOCOL_ALONE = {"http", "https", "ws", "wss"}
MAY_NAME_IT = {"frontend/src/voice/mic-probe.ts", "custom_components/neonplan3d/schema.py"}
PLACES = ("custom_components/neonplan3d", "robot/custom_components", "frontend/src")
# Without the built files the check would say nothing about what a person installs.
BUILT = "custom_components/neonplan3d/frontend/neonplan3d.js"
KINDS = {".py", ".js", ".mjs", ".ts", ".json", ".html", ".css", ".yaml"}


def problems(text: str) -> list[str]:
    urls = [url.rstrip(".,;:/") for url in URL.findall(text)]
    rest = URL.sub("", text)
    return [url for url in urls if url not in ALLOWED] + [
        match.group(0) for pattern in (VENDOR, NO_PROTOCOL) for match in pattern.finditer(rest)
    ]


def may_name_it(root: Path, path: Path) -> bool:
    return path.relative_to(root).as_posix() in MAY_NAME_IT or path.parent == (root / BUILT).parent


def files(root: Path) -> list[Path]:
    return [
        path
        for place in PLACES
        for path in sorted((root / place).rglob("*"))
        if path.suffix in KINDS and not path.name.endswith(".test.ts")
    ]


def main(root: Path) -> int:
    if not (root / BUILT).is_file():
        print("network: there are no built files. Run `just build` first.", file=sys.stderr)
        return 1
    found = files(root)
    bad = [(path, item) for path in found for item in problems(path.read_text())]
    bad = [(path, item) for path, item in bad if item.lower() not in PROTOCOL_ALONE or not may_name_it(root, path)]
    for path, item in bad:
        print(f"network: {path.relative_to(root)}: {item[:120]}", file=sys.stderr)
    print(f"network: {len(found)} files, {len(bad)} problems")
    return 1 if bad or not found else 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]) if len(sys.argv) > 1 else Path.cwd()))
