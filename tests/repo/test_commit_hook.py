"""The hook that checks a commit before it exists."""

import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).parents[2]
OWNER = "1+rbrayner@users.noreply.github.com"
UTC = {"GIT_AUTHOR_DATE": "1700000000 +0000", "GIT_COMMITTER_DATE": "1700000000 +0000"}


class CommitHookTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        for name in (".githooks/commit-msg", "scripts/privacy_check.py", "scripts/approved-images.txt"):
            (self.root / name).parent.mkdir(exist_ok=True)
            shutil.copy(ROOT / name, self.root / name)
        self.git("init", "-q")
        self.git("config", "core.hooksPath", ".githooks")

    def git(self, *args, env=None):
        words = "\n".join(["purplecastle", *(f"word{i:02}x" for i in range(12))])
        return subprocess.run(
            ["git", *args],
            cwd=self.root,
            capture_output=True,
            env={**os.environ, "PRIVACY_WORDS": words, **(env or {})},
        ).returncode

    def commit(self, message="A change", email=OWNER, dates=UTC):
        identity = ("-c", "user.name=x", "-c", f"user.email={email}")
        return self.git(*identity, "commit", "-q", "--allow-empty", "-m", message, env=dates)

    def test_a_clean_commit_passes(self):
        self.assertEqual(self.commit(), 0)

    def test_private_data_makes_no_commit(self):
        self.assertNotEqual(self.commit(message="Clean the purplecastle"), 0)
        self.assertNotEqual(self.commit(email="somebody@" + "private.org"), 0)
        self.assertNotEqual(self.commit(dates={**UTC, "GIT_COMMITTER_DATE": "1700000000 +0900"}), 0)
        (self.root / "a.txt").write_text("purplecastle")
        self.git("add", "a.txt")
        self.assertNotEqual(self.commit(), 0)
        self.assertNotEqual(self.git("rev-parse", "-q", "--verify", "HEAD"), 0, "there is no commit")


if __name__ == "__main__":
    unittest.main()
