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
            built = Path(directory) / "custom_components/neonplan3d/frontend/neonplan3d.js"
            built.parent.mkdir(parents=True)
            built.write_text("")
            path = Path(directory) / name
            path.parent.mkdir(parents=True, exist_ok=True)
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

    def test_other_ways_to_write_an_address_fail(self):
        for text in (
            "'//cdn.example.com/a.js'",
            "@import url(//cdn.example.com/a.css)",
            '"https://1.2.3.4/x"',
            "`https://${host}/x`",
            '"https://" + host',
            '"HTTPS://EXAMPLE.COM"',
            '"https://user@example.com"',
        ):
            self.assertEqual(self.check("frontend/src/a.ts", text), 1, text)
        for name in ("frontend/src/a.mjs", "robot/custom_components/robot_room/a.py"):
            self.assertEqual(self.check(name, '"https://api.example.com"'), 1, name)

    def test_a_comment_is_not_an_address(self):
        self.assertEqual(self.check("frontend/src/a.ts", "// a comment.example\nconst a = 1; //b.c"), 0)

    def test_a_test_file_is_not_in_the_build(self):
        self.assertEqual(self.check("frontend/src/a.test.ts", "https://api.example.com"), 0)

    def test_without_the_built_files_it_fails(self):
        with tempfile.TemporaryDirectory() as directory:
            run = subprocess.run([sys.executable, str(SCRIPT), directory], capture_output=True, text=True)
        self.assertEqual(run.returncode, 1)
        self.assertIn("just build", run.stderr)


if __name__ == "__main__":
    unittest.main()
