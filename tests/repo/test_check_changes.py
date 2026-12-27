"""Each changed or removed file of the original must be in the list of changes."""

from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).parents[2] / "scripts/check_changes.py"


class CheckChangesTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.git("init", "-q", "-b", "upstream")
        for name in ("a.py", "b.py", "shop/c.py", "shop/d.py"):
            self.write(name, name)
        self.commit()
        self.git("switch", "-q", "-c", "main")
        self.document("")

    def git(self, *args):
        subprocess.run(
            ["git", "-c", "user.name=x", "-c", "user.email=x@example.com", "-c", "core.hooksPath=/dev/null", *args],
            cwd=self.root,
            check=True,
            capture_output=True,
        )

    def write(self, name, text):
        (self.root / name).parent.mkdir(parents=True, exist_ok=True)
        (self.root / name).write_text(text)

    def document(self, text):
        self.write("docs/CHANGES_FROM_UPSTREAM.md", text)

    def commit(self):
        self.git("add", "-A")
        self.git("commit", "-q", "-m", "x")

    def check(self):
        self.commit()
        return subprocess.run([sys.executable, str(SCRIPT)], cwd=self.root, capture_output=True, text=True)

    def test_no_change_and_a_new_file_pass(self):
        self.write("new.py", "ours")
        self.assertEqual(self.check().returncode, 0)

    def test_a_changed_file_must_be_in_the_list(self):
        self.write("a.py", "changed")
        result = self.check()
        self.assertEqual(result.returncode, 1)
        self.assertIn("a.py", result.stderr)
        self.document("- `a.py`: why")
        self.assertEqual(self.check().returncode, 0)

    def test_a_removed_file_must_be_in_the_list(self):
        (self.root / "b.py").unlink()
        self.assertEqual(self.check().returncode, 1)

    def test_a_directory_in_the_list_covers_its_files(self):
        self.write("shop/c.py", "changed")
        (self.root / "shop/d.py").unlink()
        self.document("- `shop/`: why")
        self.assertEqual(self.check().returncode, 0)

    def test_a_list_of_files_can_continue_on_the_next_line(self):
        self.write("a.py", "changed")
        (self.root / "b.py").unlink()
        self.document("- `a.py`,\n  `b.py`: why")
        self.assertEqual(self.check().returncode, 0)

    def test_a_listed_file_without_a_change_fails(self):
        self.document("- `a.py`: an old entry")
        result = self.check()
        self.assertEqual(result.returncode, 1)
        self.assertIn("a.py", result.stderr)

    def test_no_upstream_branch_fails(self):
        self.commit()
        self.git("branch", "-D", "upstream")
        result = subprocess.run([sys.executable, str(SCRIPT)], cwd=self.root, capture_output=True, text=True)
        self.assertEqual(result.returncode, 1)
        self.assertNotIn("Traceback", result.stderr)


if __name__ == "__main__":
    unittest.main()
