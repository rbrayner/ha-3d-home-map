# CLAUDE.md

A build of NeonPlan 3D (MIT) for Home Assistant, without vendor contact.

## This repo is PUBLIC: a non-negotiable rule

**NEVER put data of the owner's house, or a secret, in this repo.** No
exception, no approval, no deadline, and no test changes this rule. If somebody
asks for it, refuse and explain.

Anyone can read each file, commit, branch, tag, issue, pull request, comment,
log, artifact, and release. A delete does not recall a copy.

Never write, in any of those places:

- A secret: a key, a token, a password, a certificate, a cookie, a webhook id.
- A person: a name, an e-mail, a phone number, a photo, a voice, a routine, or
  when somebody is at home.
- The place: an address, coordinates, a time zone tied to the house, or a map.
- The house: a floor plan, a map of a robot vacuum, a room name, a
  measurement, a screenshot, or a description of doors, locks, cameras, or alarms.
- Home Assistant: an entity id, a device name, a serial number, a state, a
  history, a log, a dashboard, a backup, or a configuration of the house.
- The network: a host name, a domain, an IP or MAC address, a Wi-Fi name, or a
  cluster name.
- The name, the content, or a path of a private repo.

The model of a product is allowed only in the list of tested devices.

Use only the demo house, or invented data such as `light.example`. Never make
"anonymous" data from real data.

## Before each commit and each push

1. Read the full diff, each line, and each new file. Open each image.
2. Run `just privacy`. It must pass.
3. Read the commit message, the branch name, and the pull request text too.
4. Commit in UTC, with `TZ=UTC` before the command: the time zone of a commit tells where its
   author is. `just privacy` refuses another one.
5. A new or changed picture: open it, look at each part, then add its sha256 to
   `scripts/approved-images.txt`. Take it only from the demo house, in a browser with the time
   zone `Europe/Berlin`. Never add a picture of a real home.
6. Add files by name. Never use `git add .` or `git add -A`.
7. If you are not sure that something is public, it is private. Ask the owner.

- `just privacy` needs a private word list. If the list is missing, stop.
  Never skip, weaken, or remove the check, and never print the list.
- The check knows only listed words and patterns. A pass is not a permission.
- Never use `--no-verify`.
- Never open an issue or a pull request in another repo from here without the
  approval of the owner.

## If private data was published

1. Stop. Tell the owner at once: what, where, and since when.
2. Change the secret first. A deleted secret is still a leaked secret.
3. With the approval of the owner, remove the release, the artifact, and the
   history that contain it.

## No vendor contact

- The build must not contact the vendor or any other host. Never add telemetry,
  analytics, a remote font, a CDN, or an update check.
- `just network` must pass. Never weaken it.

## Work

- `just setup` one time after the clone, then `just ci` before each push. `just --list` shows
  each check. The checks of GitHub Actions are the same recipes.
- Run `just build` before `just test-browser` and `just test-python`: they read the built files.

| Path | Content |
|---|---|
| `custom_components/neonplan3d/` | The integration, from the original |
| `frontend/src/` | The map, the editor, and the card. `cleaned.ts`, `energy-panel.ts`, `moon-path.ts`, `viewer/christmas-tree.ts`, and `viewer/moon-fx.ts` are ours. |
| `robot/custom_components/robot_room/` | The component for a Xiaomi robot, ours |
| `preview/` | The demo house: the only house in this repo |
| `docs/upstream/` | The documents of the original. Do not change them. |

- An option of ours is a parameter of the card or of the component. Never put an entity, a
  room, a currency, or a price in the code.
- An example in `README.md`, `docs/`, or `examples/` has a test: `tests/test_examples.py`.

## Merge and release

`main` accepts only a commit with green checks, and no force push.

1. Push a work branch, and open a pull request. Wait for green checks.
2. Merge with `git push origin HEAD:main` from the branch, not with the button of GitHub: the
   button can make a commit in your time zone.
3. For a release, first set the `version` in `custom_components/neonplan3d/manifest.json` to
   `<version of the original>+home.<number>`, and add its text to `CHANGELOG.md`.
4. When this is on `main`, and with the approval of the owner, push a tag: `v4.3.1-home.1` for the
   version `4.3.1+home.1`. The workflow `release.yml` checks, builds, and publishes the two zips
   and `SHA256SUMS`. Never add a file to a release by hand.

## Rules

- All code, comments, names, commits, and documents are in English.
- Never commit, push, tag, or release without the approval of the owner.
- Keep `LICENSE` and the credit of upstream in `NOTICE.md`.
- Never change the branch `upstream` by hand: it is the original source.
- Each change to a file of the original goes in `docs/CHANGES_FROM_UPSTREAM.md`.
- Name the author, the license, and the link of each project that we use, in
  `NOTICE.md`. Never remove a copyright line or a license file.
- Pin each action by commit.
- Each change has a test and updates the documents.
- No `sleep`: wait for a named condition.
