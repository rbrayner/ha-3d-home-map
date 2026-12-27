"""The tag and the notes of a release."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).parents[2]
SCRIPT = ROOT / "scripts/release_notes.py"
NOTES = "# C\n\n## 1.2.3+home.2\n\nNew.\n\n## 1.2.3+home.1\n\nOld.\n"


class ReleaseNotesTest(unittest.TestCase):
    def run_script(self, tag, version="1.2.3+home.2", changelog=NOTES):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            manifest = root / "custom_components/neonplan3d/manifest.json"
            manifest.parent.mkdir(parents=True)
            manifest.write_text(json.dumps({"version": version}))
            (root / "upstream.json").write_text('{"version": "1.2.3"}')
            (root / "CHANGELOG.md").write_text(changelog)
            return subprocess.run([sys.executable, str(SCRIPT), tag], cwd=root, capture_output=True, text=True)

    def test_the_notes_are_the_text_of_the_version_only(self):
        self.assertEqual(self.run_script("v1.2.3-home.2").stdout, "New.\n")

    def test_a_tag_that_does_not_fit_fails(self):
        for tag in ("v1.2.3-home.1", "1.2.3-home.2", "v1.2.3+home.2"):
            self.assertIn("is not for the version", self.run_script(tag).stderr, tag)

    def test_a_version_without_the_one_of_the_original_fails(self):
        for version in ("1.2.3", "1.2.4+home.1", "1.2.3+home.0"):
            self.assertEqual(self.run_script(f"v{version.replace('+', '-')}", version).returncode, 1, version)

    def test_without_a_text_it_fails(self):
        self.assertEqual(self.run_script("v1.2.3-home.2", changelog="# C\n\n## 1.2.3+home.1\n\nOld.\n").returncode, 1)

    def test_the_version_of_this_repo_has_notes(self):
        version = json.loads((ROOT / "custom_components/neonplan3d/manifest.json").read_text())["version"]
        tag = f"v{version.replace('+', '-')}"
        run = subprocess.run([sys.executable, str(SCRIPT), tag], cwd=ROOT, capture_output=True)
        self.assertEqual(run.returncode, 0, run.stderr)


if __name__ == "__main__":
    unittest.main()
