"""The privacy check, with invented words and fake secrets made at run time."""

import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import zipfile

SCRIPT = Path(__file__).parents[2] / "scripts/privacy_check.py"
WORDS = "\n".join(["purplecastle", "são-inventado", *(f"inventedword{n}" for n in range(10))])


class PrivacyCheckTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        self.root = Path(self.dir.name)
        self.git("init", "-q")
        self.write("ok.txt", "light.example")
        self.commit("first")

    def git(self, *args, env=None):
        subprocess.run(
            ["git", "-c", "user.name=x", "-c", "user.email=x@example.com", "-c", "core.hooksPath=/dev/null", *args],
            cwd=self.root,
            check=True,
            capture_output=True,
            env={**os.environ, **(env or {})},
        )

    def write(self, name, text):
        (self.root / name).write_text(text)

    def commit(self, message):
        self.git("add", "-A")
        self.git("commit", "-q", "-m", message)

    def check(self, *args, words=WORDS):
        env = {**os.environ, "PRIVACY_WORDS": words, "HOME": self.dir.name}
        run = subprocess.run(
            [sys.executable, str(SCRIPT), *args], cwd=self.root, env=env, capture_output=True, text=True
        )
        self.assertNotIn("purplecastle", (run.stdout + run.stderr).lower())
        self.assertNotIn("Traceback", run.stderr)
        return run.returncode

    def test_a_clean_repo_passes(self):
        self.assertEqual(self.check("--history", "HEAD"), 0)

    def test_no_word_list_fails(self):
        self.assertEqual(self.check(words=""), 1)
        self.assertEqual(self.check(words="one\ntwo"), 1)

    def test_a_word_in_a_new_file_fails_in_any_case(self):
        self.write("new.txt", "the PurpleCastle")
        self.assertEqual(self.check(), 1)

    def test_a_word_with_an_accent_fails_in_any_case(self):
        self.write("new.txt", "SÃO-INVENTADO")
        self.assertEqual(self.check(), 1)

    def test_a_word_in_a_file_name_fails(self):
        self.write("purplecastle.txt", "x")
        self.assertEqual(self.check(), 1)

    def test_a_staged_word_fails_after_the_file_is_clean_again(self):
        self.write("ok.txt", "purplecastle")
        self.git("add", "ok.txt")
        self.write("ok.txt", "light.example")
        self.assertEqual(self.check(), 1)

    def test_a_deleted_word_fails_in_the_history(self):
        self.write("ok.txt", "purplecastle")
        self.commit("second")
        self.write("ok.txt", "light.example")
        self.commit("third")
        self.assertEqual(self.check(), 0)
        self.assertEqual(self.check("--history", "HEAD~2..HEAD"), 1)

    def test_a_word_in_a_commit_message_fails(self):
        self.git("commit", "-q", "--allow-empty", "-m", "for purplecastle")
        self.assertEqual(self.check("--history", "HEAD"), 1)

    def test_a_word_in_a_zip_fails(self):
        path = self.root.parent / f"{self.root.name}.zip"
        self.addCleanup(path.unlink)
        with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("a.js", "purplecastle" * 50)
        self.assertEqual(self.check(str(path)), 1)

    def test_secrets_and_addresses_fail(self):
        for text in (
            "gh" + "p_" + "a" * 36,
            "AGE-SECRET-" + "KEY-1" + "Q" * 30,
            "-----BEGIN " + "PRIVATE KEY-----",
            "192.168." + "1.20",
            "100.100." + "1.1",
            "someone@" + "gmail.com",
            "latitude: " + "-12.34567",
        ):
            with self.subTest(text[:8]):
                self.write("new.txt", text)
                self.assertEqual(self.check(), 1)

    def test_only_the_listed_public_examples_pass(self):
        self.write("new.txt", "longitude: " + "13.405 and 192.168." + "1.5, support@" + "github.com")
        self.assertEqual(self.check(), 0)
        self.write("new.txt", "longitude: " + "13.4059")
        self.assertEqual(self.check(), 1)

    def test_private_kinds_of_file_fail(self):
        for name in (".env", "secrets.yaml", "a.enc.yaml"):
            with self.subTest(name):
                self.write(name, "x")
                self.assertEqual(self.check(), 1)
                (self.root / name).unlink()

    def test_a_word_in_the_name_or_the_message_of_a_tag_fails(self):
        self.assertEqual(self.check("--text", "refs/heads/purplecastle"), 1)
        self.git("tag", "-a", "v1", "-m", "the purplecastle")
        self.assertEqual(self.check("--text", "refs/tags/v1"), 1)
        self.git("tag", "-a", "v2", "-m", "a release")
        self.assertEqual(self.check("--text", "v2", "--text", "main"), 0)

    def test_a_picture_that_nobody_approved_fails(self):
        for start in (b"\x89PNG\r\n", b"\xff\xd8\xff\xe0", b"RIFF1234WEBP"):
            (self.root / "new.bin").write_bytes(start + b"x")
            self.assertEqual(self.check(), 1, start)

    def test_the_dates_of_the_owner_must_be_in_utc(self):
        owner = "1+rbrayner@users.noreply.github.com"
        for email, zone, result in ((owner, "+0900", 1), (owner, "+0000", 0), ("x@example.com", "+0900", 0)):
            date = f"1700000000 {zone}"
            self.git(
                *("-c", f"user.email={email}", "commit", "-q", "--allow-empty", "-m", "x", "--date", date),
                env={"GIT_COMMITTER_DATE": date},
            )
            self.assertEqual(self.check("--history", "-1 HEAD"), result, (email, zone))

    def test_a_merge_on_github_passes(self):
        self.write("ok.txt", "noreply@github.com")
        self.assertEqual(self.check(), 0)


if __name__ == "__main__":
    unittest.main()
