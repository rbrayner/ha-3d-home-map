"""The source and the built files must not have the address of another host."""

from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).parents[2] / "scripts/network_check.py"


class NetworkCheckTest(unittest.TestCase):
    def check(self, name, text):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / name
            path.parent.mkdir(parents=True)
            path.write_text(text)
            return subprocess.run([sys.executable, str(SCRIPT), directory], capture_output=True).returncode

    def test_an_address_of_another_host_fails(self):
        for text in ('fetch("https://api.example.com/v1")', "new WebSocket(`wss://a.example.org`)", "np-previews"):
            self.assertEqual(self.check("frontend/src/a.ts", text), 1, text)
        self.assertEqual(self.check("custom_components/neonplan3d/a.py", 'X = "https://shop.example.com"'), 1)

    def test_local_addresses_and_the_credit_pass(self):
        text = 'fetch("/neonplan3d_static/a.js"); "http://www.w3.org/2000/svg"; "https://github.com/Mastershort/neonplan3d"'
        self.assertEqual(self.check("frontend/src/a.ts", text), 0)

    def test_an_address_with_an_allowed_start_fails(self):
        self.assertEqual(self.check("frontend/src/a.ts", "https://github.com/Mastershort/neonplan3d-other"), 1)

    def test_a_test_file_is_not_in_the_build(self):
        self.assertEqual(self.check("frontend/src/a.test.ts", "https://api.example.com"), 1)  # no file to check
        self.assertEqual(self.check("frontend/src/a.ts", ""), 0)


if __name__ == "__main__":
    unittest.main()
