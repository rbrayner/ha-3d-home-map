# Install, update, and build

The [README](../README.md#install) has the steps for a new installation.

## Check the download

Download `SHA256SUMS` from the same release, into the same directory. Then run:

```bash
shasum -a 256 --check --ignore-missing SHA256SUMS
```

Result: `neonplan3d.zip: OK`. With another result, delete the file and do not install it.

## Change from the original NeonPlan 3D

This project uses the same name, `neonplan3d`. Only one of the two can be installed.

1. Make a backup of Home Assistant.
2. If a store installed the original, remove it there. Do not remove the integration in
   **Devices & services**: this deletes your plan.
3. Delete the directory `config/custom_components/neonplan3d`.
4. Install this project: steps 1 and 2 of the README.
5. Load the page again without the cache.

Result: your plan, your cards, and your settings are the same as before. An old Pro key stays
in the storage of Home Assistant, but nothing reads it.

## Go back to the original

1. Remove each Christmas tree and each item **Fairy lights** from your plan. The original does not
   know them.
2. Remove these options from your cards: `energy_panel`, `weather_panel`, `cleaning`, and `moon`. Also remove
   `cleaning` from `controls` and from `heatmap`.
3. Delete the directory, and install the original.

## Update

1. Read the notes of the release.
2. Download the new files and check them.
3. Replace the directory `config/custom_components/neonplan3d`. Do not mix old and new files.
4. Restart Home Assistant, and load the page again.

This project never looks for an update: that is a contact with another host. To get a message
for a new release, select **Watch → Custom → Releases** on GitHub.

If a program installs your components, pin the version and the sha256 of the zip.

## Build it yourself

You need Git, Node.js 24, [`just`](https://just.systems), and
[`uv`](https://docs.astral.sh/uv/). `just ci` also needs Docker and Chrome.

```bash
git clone https://github.com/rbrayner/ha-3d-home-map
cd ha-3d-home-map
just setup
just build
```

Then copy `custom_components/neonplan3d` to `config/custom_components/`. For the robot, also
copy `robot/custom_components/robot_room`.

To try the map with the demo house, start a web server in the repo, and open
`preview/index.html`:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

## Where your data is

The plan is in `config/.storage`, so each backup of Home Assistant has it. The editor can also
save it as a file: see [the manual](upstream/manual.md#10-backup-and-moving). The cards are in
your dashboards.
