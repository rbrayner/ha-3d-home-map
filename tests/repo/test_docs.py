"""The links between the documents."""

from pathlib import Path
import re
import unittest

ROOT = Path(__file__).parents[2]
DOCS = [*ROOT.glob("*.md"), *ROOT.glob("docs/*.md")]
LINK = re.compile(r"\]\(([^)\s]+)\)")


def anchors(path):
    titles = re.findall(r"^#+ (.+)$", path.read_text(), re.MULTILINE)
    return {re.sub(r"[^\w\- ]", "", title.lower()).strip().replace(" ", "-") for title in titles}


class Links(unittest.TestCase):
    def test_each_local_link_has_its_file_and_its_title(self):
        wrong = []
        for doc in DOCS:
            for link in LINK.findall(doc.read_text()):
                # "../../../" leaves the files: it is a page of GitHub
                if link.startswith(("http", "../../../")):
                    continue
                name, _, anchor = link.partition("#")
                target = (doc.parent / name).resolve() if name else doc
                if not target.exists() or (anchor and anchor not in anchors(target)):
                    wrong.append(f"{doc.relative_to(ROOT)}: {link}")
        self.assertEqual(wrong, [])


if __name__ == "__main__":
    unittest.main()
