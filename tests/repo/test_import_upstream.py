"""The import takes the source of the original, and nothing else."""

from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).parents[2] / "scripts"))

from import_upstream import destination


class DestinationTest(unittest.TestCase):
    def test_the_source_keeps_its_path(self):
        for name in ("LICENSE", "frontend/src/card.ts", "tests/test_init.py", "tools/fp3dpack.py"):
            self.assertEqual(destination(name), name)

    def test_the_documents_move(self):
        self.assertEqual(destination("README.md"), "docs/upstream/README.md")

    def test_the_other_parts_stay_out(self):
        for name in (
            ".github/workflows/ci.yml",
            ".gitignore",
            "tools/other.py",
            "docs/images/a.png",
            "custom_components/neonplan3d/frontend/neonplan3d.js",
        ):
            self.assertIsNone(destination(name))


if __name__ == "__main__":
    unittest.main()
