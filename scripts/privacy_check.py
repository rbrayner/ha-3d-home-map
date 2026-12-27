#!/usr/bin/env python3
"""Refuse private data and secrets in this public repo (CLAUDE.md).

Usage: privacy_check.py [--history <git range>] [--text <name>] [<zip> ...]

It reads each file that git tracks or that is new, and each zip. With --history, it
also reads each file version and each message of those commits. --text is for the name of
a branch or a tag. It prints only a place and a reason, never the text that it found.

No program can say what is in a picture. So a person opens each new picture, and then adds
its sha256 to APPROVED_IMAGES. Another picture fails.

The private words are in the variable PRIVACY_WORDS or in the file WORDS_FILE, one on
each line. Without them the check fails: a check that knows nothing must not pass.
"""

import argparse
import hashlib
import io
import os
from pathlib import Path
import re
import subprocess
import sys
import zipfile

WORDS_FILE = Path.home() / ".config/ha-3d-home-map/private-words.txt"
MIN_WORDS = 10
APPROVED_IMAGES = Path(__file__).with_name("approved-images.txt")
IMAGE = re.compile(
    rb"\x89PNG|\xff\xd8\xff|GIF8|RIFF....WEBP|BM.{4}\0\0\0\0|\0\0\x01\0|II\*\0|MM\0\*|....ftyp|%PDF", re.DOTALL
)
# The time zone of a commit tells where its author is. The owner commits in UTC.
OWNER = b"+rbrayner@users.noreply.github.com"
COMMIT_DATES = re.compile(rb"^(?:author|committer) .* \d+ ([+-]\d{4})$", re.MULTILINE)
PATTERNS = {
    "a private key": rb"-----BEGIN [A-Z ]*PRIVATE KEY-----",
    "an age key": rb"AGE-SECRET-KEY-1[0-9A-Z]{20}",
    "a GitHub token": rb"gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40}",
    "an API key": rb"(?<![A-Za-z0-9])sk-[A-Za-z0-9_-]{40}|AKIA[0-9A-Z]{16}",
    "a JSON web token": rb"eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}",
    "a private address": rb"(?<![\d.])(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01])"
    rb"|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.\d{1,3}\.\d{1,3}(?![\d.])",
    "an e-mail address": rb"[A-Za-z0-9._%+-]+@(?!users\.noreply\.github\.com|example\.(?:com|org))"
    rb"[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.(?:com|org|net|br|de|io|me|dev)\b",
    "coordinates": rb"(?i)\b(?:latitude|longitude)\b[\"']?\s*[:=]\s*-?\d{1,3}\.\d{3,}",
}
# The signature of Dependabot, the committer of a merge on GitHub, and the examples in the tests of the
# original: the center of Berlin, and usual addresses.
PUBLIC_EXAMPLES = {
    b"support@github.com",
    b"noreply@github.com",
    b"latitude: 52.5003",
    b"longitude: 13.4002",
    b"longitude: 13.405",
    b"10.0.0.2",
    b"192.168.1.5",
}
PRIVATE_FILES = re.compile(
    r"(^|/)(\.env[^/]*|secrets\.ya?ml|[^/]*\.enc\.ya?ml|[^/]*\.tfstate[^/]*|id_(rsa|ed25519)[^/]*|private-words[^/]*|\.storage/.*)$"
)


def git(*args: str) -> bytes:
    return subprocess.run(["git", *args], check=True, capture_output=True).stdout


def private_words() -> list[bytes]:
    text = os.environ.get("PRIVACY_WORDS", "")
    if not text.strip() and WORDS_FILE.is_file():
        text = WORDS_FILE.read_text()
    return [w.strip().lower().encode() for w in text.splitlines() if w.strip() and not w.startswith("#")]


def is_approved(image: bytes) -> bool:
    approved = {line.split()[0] for line in APPROVED_IMAGES.read_text().splitlines() if line.strip()}
    return hashlib.sha256(image).hexdigest() in approved


def problems(name: str, data: bytes, words: list[bytes]) -> list[str]:
    found = []
    if IMAGE.match(data) and not is_approved(data):
        found.append("a picture that nobody approved: open it, then add its sha256 to scripts/approved-images.txt")
    if PRIVATE_FILES.search(name):
        found.append("a private kind of file")
    # bytes.lower() changes only ASCII, so compare the text form for accents.
    text = data.decode("utf-8", "ignore").lower().encode()
    if any(w in text or w in name.lower().encode() for w in words):
        found.append("a private word")
    return found + [
        reason
        for reason, pattern in PATTERNS.items()
        if any(match.group(0) not in PUBLIC_EXAMPLES for match in re.finditer(pattern, data))
    ]


def zip_files(name: str, data: bytes):
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        for entry in archive.namelist():
            yield f"{name}!{entry}", archive.read(entry)


def tree_files():
    for name in git("ls-files", "-z", "--cached", "--others", "--exclude-standard").decode().split("\0"):
        path = Path(name)
        if name and path.is_symlink():
            yield name, os.readlink(path).encode()
        elif name and path.is_file():
            yield name, path.read_bytes()
    # The index can differ from the file on the disk.
    for name in git("diff", "--cached", "--name-only", "--diff-filter=d", "-z").decode().split("\0"):
        if name:
            yield f"{name} (staged)", git("show", f":{name}")


def history(commits: str, wrong_zone: list[str]):
    for commit in git("rev-list", *commits.split()).decode().split():
        # the raw form: the author, the committer, their dates, and the message
        raw = git("cat-file", "commit", commit)
        yield f"the message of {commit[:12]}", raw
        if OWNER in raw and set(COMMIT_DATES.findall(raw.split(b"\n\n")[0])) != {b"+0000"}:
            wrong_zone.append(commit[:12])
        changed = (
            git("diff-tree", "--root", "-r", "-m", "--no-commit-id", "--diff-filter=d", "-z", commit)
            .decode()
            .split("\0")
        )
        for meta, name in zip(changed[::2], changed[1::2], strict=False):
            mode, blob = meta.split()[1], meta.split()[3]
            if mode != "160000":
                yield f"{name} ({commit[:12]})", git("cat-file", "blob", blob)


def tag_messages(names: list[str]):
    """The message of each annotated tag in `names`."""
    for name in names:
        ref = name if name.startswith("refs/") else f"refs/tags/{name}"
        kind = subprocess.run(["git", "cat-file", "-t", ref], capture_output=True, check=False)
        if kind.stdout.strip() == b"tag":
            yield "the message of a tag", git("cat-file", "tag", ref)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--history", action="append", default=[])
    parser.add_argument("--text", action="append", default=[])
    parser.add_argument("zips", nargs="*", type=Path)
    args = parser.parse_args()

    words = private_words()
    if len(words) < MIN_WORDS:
        print("privacy: the private word list is missing or too short. Stop: do not publish.", file=sys.stderr)
        return 1

    wrong_zone: list[str] = []
    sources = [
        tree_files(),
        *(history(h, wrong_zone) for h in args.history),
        (("a branch or a tag", text.encode()) for text in args.text),
        tag_messages(args.text),
        *(zip_files(z.name, z.read_bytes()) for z in args.zips),
    ]
    bad, count = 0, 0
    for source in sources:
        for name, data in source:
            count += 1
            for reason in problems(name, data, words):
                bad += 1
                shown = (
                    "a file whose name has a private word" if any(w in name.lower().encode() for w in words) else name
                )
                print(f"privacy: {shown}: {reason}", file=sys.stderr)
    for commit in wrong_zone:
        bad += 1
        print(f"privacy: {commit}: its dates are not in UTC. Set TZ=UTC before you make it.", file=sys.stderr)
    print(f"privacy: {count} items, {bad} problems")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
