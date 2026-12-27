#!/usr/bin/env python3
"""Make the files of a release in dist/: one zip for each component, and their sha256.

The same source gives the same bytes. Run `just build` first.
"""

import hashlib
from pathlib import Path
import sys
import zipfile

COMPONENTS = {
    "neonplan3d": "custom_components/neonplan3d",
    "robot_room": "robot/custom_components/robot_room",
}
# The license and the credits go with each copy.
LEGAL = ("LICENSE", "NOTICE.md")
NEEDED = ("frontend/neonplan3d.js", "frontend/neonplan3d-3d.js", "frontend/THIRD_PARTY_LICENSES.txt")


def content(root: Path, folder: Path) -> dict[str, bytes]:
    files = {
        path.relative_to(folder).as_posix(): path.read_bytes()
        for path in folder.rglob("*")
        if path.is_file() and "__pycache__" not in path.parts and not path.name.startswith(".")
    }
    return files | {name: (root / name).read_bytes() for name in LEGAL}


def main(root: Path) -> int:
    missing = [name for name in NEEDED if not (root / COMPONENTS["neonplan3d"] / name).is_file()]
    if missing:
        print(f"package: run `just build` first: {', '.join(missing)}", file=sys.stderr)
        return 1
    dist = root / "dist"
    dist.mkdir(exist_ok=True)
    sums = []
    for name, folder in COMPONENTS.items():
        target = dist / f"{name}.zip"
        with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
            for path, data in sorted(content(root, root / folder).items()):
                info = zipfile.ZipInfo(path)  # a fixed date and fixed rights
                info.compress_type = zipfile.ZIP_DEFLATED
                info.external_attr = 0o644 << 16
                archive.writestr(info, data)
        sums.append(f"{hashlib.sha256(target.read_bytes()).hexdigest()}  {target.name}\n")
    (dist / "SHA256SUMS").write_text("".join(sums))
    print("".join(sums), end="")
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]) if len(sys.argv) > 1 else Path.cwd()))
