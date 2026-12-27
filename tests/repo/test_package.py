"""The files of a release."""

from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import zipfile

SCRIPT = Path(__file__).parents[2] / "scripts/package.py"
MAP = "custom_components/neonplan3d"
ROBOT = "robot/custom_components/robot_room"


class PackageTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        for name in (
            *("LICENSE", "NOTICE.md", f"{MAP}/manifest.json", f"{MAP}/__pycache__/a.pyc", f"{MAP}/.DS_Store"),
            *(f"{MAP}/frontend/{file}" for file in ("neonplan3d.js", "neonplan3d-3d.js", "THIRD_PARTY_LICENSES.txt")),
            f"{ROBOT}/manifest.json",
        ):
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(name)

    def run_script(self):
        return subprocess.run([sys.executable, str(SCRIPT), str(self.root)], capture_output=True, text=True)

    def test_each_zip_has_its_component_and_the_licenses_and_nothing_else(self):
        self.assertEqual(self.run_script().returncode, 0)
        names = {
            name: set(zipfile.ZipFile(self.root / f"dist/{name}.zip").namelist())
            for name in ("neonplan3d", "robot_room")
        }
        legal = {"LICENSE", "NOTICE.md", "manifest.json"}
        built = {"frontend/neonplan3d.js", "frontend/neonplan3d-3d.js", "frontend/THIRD_PARTY_LICENSES.txt"}
        self.assertEqual(names, {"neonplan3d": legal | built, "robot_room": legal})

    def test_the_sums_are_right_and_stay_the_same(self):
        first = self.run_script().stdout
        (self.root / MAP / "manifest.json").touch()
        self.assertEqual(self.run_script().stdout, first)
        run = subprocess.run(["shasum", "-a", "256", "--check", "SHA256SUMS"], cwd=self.root / "dist")
        self.assertEqual(run.returncode, 0)

    def test_without_a_build_there_is_no_zip(self):
        (self.root / MAP / "frontend/neonplan3d.js").unlink()
        self.assertEqual(self.run_script().returncode, 1)
        self.assertFalse((self.root / "dist").exists())


if __name__ == "__main__":
    unittest.main()
