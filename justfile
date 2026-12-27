# Refuse private data in the files and in each commit that is not on GitHub.
privacy *zips:
    python3 scripts/privacy_check.py --history "HEAD --not --remotes" {{ zips }}

# Test the scripts of the repo.
test-repo:
    python3 -m unittest discover -s tests/repo -v
