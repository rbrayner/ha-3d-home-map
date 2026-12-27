# Changes from the original

This project is a modified copy of [NeonPlan 3D](https://github.com/Mastershort/neonplan3d)
by Mastershort (MIT). [`upstream.json`](../upstream.json) has the version and the commit of
the original. The branch [`upstream`](../../../tree/upstream) has its source without a change,
so this command shows each difference:

```bash
git diff upstream main
```

`just changes` compares this list with the real differences, and CI runs it. A list item
starts with the names of the files.

## Not imported

`scripts/import_upstream.py` leaves these parts out: the license server and its tools, the
website, the videos and pictures, the firmware tools, the workflows, the release notes, the
German manual, and the built files. We build the files in CI. The README, the changelog, and
the manual of the original are in [`docs/upstream/`](upstream/).

## Changed files

### The build and the checks

- `LICENSE`: a second copyright line for our changes. The line of the original stays.
- `requirements_test.txt`: replaced by `requirements-dev.txt`, with exact versions and hashes.
- `frontend/package.json`, `frontend/package-lock.json`: a lint tool, and no scripts for the
  files that we did not import.
- `frontend/pack-images.mjs`: removed, with `puppeteer-core`. It made pictures for the shop.
- `frontend/build.mjs`, `frontend/src/import/app.ts`: no import page. It belongs to the website
  of the original, and it sends usage data to that website.
- `frontend/src/unreleased-guard.test.ts`: removed. It checks the sales texts of the original.

## Import a new version of the original

1. Clone the original at the new tag, outside this repo.
2. Copy `scripts/import_upstream.py` outside this repo. Then run
   `git switch upstream && python3 COPY CHECKOUT`.
3. Read `git status` and the full diff. Then add the files and commit.
4. Run `git switch main && git merge upstream`.
5. Correct this document, and run `just ci`.
