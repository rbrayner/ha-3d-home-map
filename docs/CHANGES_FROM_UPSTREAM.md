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
- `preview/index.html`, `preview/demo-data.js`, `preview/demo-history.js`,
  `preview/demo-packs.js`: the demo house is in English and in US dollars. It does not refuse time
  travel, and it has no banner of the website of the original.
- `docs/packs.md`: removed. It tells the publisher how to sign and sell packs, in German.
- `docs/plan-format.md`, `docs/ai-import.md`: only the English part.

### No contact with another host

The original contacts its shop only with a key, and sends reports only when a person selects
that. We removed the code of both, so that no setting can start a contact.
`just network` and `just test-browser` check the result.

- `custom_components/neonplan3d/license.py`, `tests/test_license.py`: removed. The client of the
  shop: keys, downloads, the trial, and the previews.
- `custom_components/neonplan3d/diagnostics_report.py`, `tests/test_diagnostics_report.py`,
  `frontend/src/diagnostics.ts`, `frontend/src/diagnostics.test.ts`: removed. The reports of use
  and errors. `frontend/src/device-class.ts` has the one function that the map needs.
- `custom_components/neonplan3d/__init__.py`, `custom_components/neonplan3d/const.py`,
  `custom_components/neonplan3d/storage.py`, `custom_components/neonplan3d/websocket.py`,
  `custom_components/neonplan3d/packs.py`, `custom_components/neonplan3d/manifest.json`: no
  timers, commands, or storage for the two. The links go to this repo. An old key stays in
  `.storage`, and nothing reads it.
- `frontend/src/surround-fetch.ts`, `frontend/src/load-osm.ts`,
  `frontend/src/surroundings.test.ts`: removed the download of the streets near the home: it
  sends the coordinates of the home to a map server. A plan that already has the streets
  still shows them.
- `frontend/src/trial.ts`, `frontend/src/trial.test.ts`, `frontend/src/print.ts`,
  `frontend/src/print.test.ts`, `frontend/src/star-ask.ts`, `frontend/src/star-ask.test.ts`,
  `frontend/src/beta.ts`: removed. The trial, the print service, and the request for a star.
- `frontend/src/api.ts`, `frontend/src/panel.ts`, `frontend/src/card.ts`,
  `frontend/src/building-controller.ts`, `frontend/src/locate/setup.ts`,
  `frontend/src/components/editor.ts`, `frontend/src/components/extensions.ts`,
  `frontend/src/components/fun-packs.ts`, `frontend/src/components/view3d.ts`: no screens for the
  parts above. The other paid add-ons keep their lock, and their link goes to the original.
- `frontend/src/i18n-editor.ts`, `frontend/lang/`: no texts for the reports.

### Time travel without a pack

The code of time travel is in the original, under the same MIT license. A pack from the shop
unlocks it there. Here it is always on. The only other add-on without a lock is
[the weather](#the-weather).

- `frontend/src/features.ts`, `frontend/src/features.test.ts`,
  `custom_components/neonplan3d/timetravel_rows.py`, `tests/test_timetravel.py`: no lock.
- `frontend/src/components/time-bar.ts`: no link to the beta program.
- `frontend/src/watched.test.ts`: one more test, for locks.

### The Christmas tree and the fairy lights

Two furniture types of our own, `christmas_tree` and `fairy_lights`, in a section of their own in the
library. Their lights blink while their outlet or light is on. The code is in
`frontend/src/viewer/christmas-tree.ts`, `frontend/src/viewer/fairy-lights.ts`, and
`frontend/src/viewer/blink-lights.ts`.

- `frontend/src/model.ts`, `frontend/src/library-index.ts`, `frontend/src/voice/targets.ts`,
  `frontend/src/components/furniture2d.ts`: the types, their size, their place in the library, their
  words for voice, and their symbol in the plan. `frontend/src/components/editor.ts` hangs the fairy
  lights on a wall and has their color (its texts are in `frontend/src/i18n-editor.ts`), and
  `frontend/src/components/view3d.ts` reads the entities.
- `frontend/src/viewer/furniture.ts`, `frontend/src/viewer/furniture.test.ts`: the branches, and the
  wires.
- `frontend/src/viewer/viewer3d.ts`: the lights follow the plan and the entity.
- `frontend/src/i18n.ts`: the names. The other languages have them in `frontend/lang/`.
- `preview/demo-data.js`, `preview/demo-history.js`: a tree and fairy lights in the demo house, and
  its TV has a media player.

### The rooms that a robot cleaned

A new mode of the floor colors, `cleaning`, with the card option `cleaning`. The code is in
`frontend/src/cleaned.ts`. The component `robot/custom_components/robot_room` gives the times
for Xiaomi robots. It is our own work, and the map does not need it.

- `frontend/src/heatmap.ts`, `frontend/src/card-config.ts`: the mode and the option.
  `frontend/src/card.ts` and `frontend/src/components/view3d.ts` show the button, the colors,
  and the legend.
- `frontend/src/timetravel/live.ts`, `frontend/src/timetravel/replay-hass.ts`,
  `frontend/src/timetravel/live.test.ts`, `custom_components/neonplan3d/timetravel.py`: time
  travel keeps the times. `timetravel_rows.py` has the list of the attributes.
- `pyproject.toml`: the tests find the second component.

The card option `idle_states` (`frontend/src/idle-states.ts`) lights the symbol of an item by the
sensor beside it, now and in time travel. It is in the same files as `cleaning`.

### The light through curtains

The light of the sun, and the light of the lamps at night, pass all of the covers of a window
(`frontend/src/viewer/window-light.ts`). In the original, two openings at the same place each let
in their own light. The card option `sheer_covers` (`frontend/src/sheer-covers.ts`) names the
covers of a thin fabric.

- `frontend/src/viewer/openings.ts`, `frontend/src/viewer/openings.test.ts`: by day, a thin fabric
  is bright. `frontend/src/viewer/viewer3d.ts` has the patches of light.
- `frontend/src/card.ts`, `frontend/src/card-config.ts`, `frontend/src/components/view3d.ts`: the
  option.

### The energy panel

Our own panel, with the card option `energy_panel`. The code is in `frontend/src/energy-panel.ts`
and `frontend/src/components/energy-panel.ts`. The paid "Energy Pro" of the original stays locked.
The panel uses the function of the original that draws the curve of the day.

- `frontend/src/types.ts`: the currency of Home Assistant. `frontend/src/i18n.ts` has
  `formatPower`, which was in `view3d.ts`.

### The weather

The code of the weather around the house is in the original, under the same MIT license. A pack
from the shop unlocks it there. Here it is always on.

- `frontend/src/features.ts`, `frontend/src/features.test.ts`: no lock.
- `frontend/src/viewer/sky.ts`, `frontend/src/viewer/sky.test.ts`: our own clouds
  (`frontend/src/viewer/clouds.ts`) and lightning (`frontend/src/viewer/lightning.ts`). The original
  has round clouds near the horizon, and its lightning is a flash of the whole view.
- `frontend/src/viewer/viewer3d.ts`, `frontend/src/components/view3d.ts`: the sky gets the
  lightning, and the warnings step aside for the panel.

The card option `weather_panel` is our own (`frontend/src/weather-panel.ts` and
`frontend/src/components/weather-panel.ts`).

- `frontend/src/card.ts`, `frontend/src/card-config.ts`, `frontend/src/weather.ts`: the option, and
  the list of the conditions.
- `frontend/src/weather.ts`, `frontend/src/weather.test.ts`, `frontend/src/watched.ts`: the rain sensor
  of the plan (`rain_entity`, from the original) also corrects the condition of the panel, and the map
  follows the sensor when the rain warning is off.
- `frontend/src/i18n.ts`, `frontend/lang/pt.json`: its texts, in English, German, and Portuguese.
- `frontend/src/timetravel/live.ts`, `custom_components/neonplan3d/timetravel_rows.py`,
  `tests/test_timetravel.py`: the past has the temperature and the humidity of the weather.

### The scenes on the screens

The card option `tv_screens` (`frontend/src/tv-screens.ts`) gives a lit TV a moving scene
(`frontend/src/viewer/tv-scenes.ts`). The original has a plain light there. The browser loads the
scenes only when a TV needs them.

- `frontend/src/viewer/viewer3d.ts`: puts the scenes on the screens.
- `frontend/src/card.ts`, `frontend/src/card-config.ts`, `frontend/src/components/view3d.ts`: the
  option.

### The moon

The original draws a moon in the right phase, at an invented place. Our map calculates its real
direction and height, and draws its way over the house, with its rise and set. The card option
`moon: false` hides each moon. The code is in `frontend/src/moon-path.ts` and
`frontend/src/viewer/moon-fx.ts`.

- `frontend/src/viewer/sky.ts`: its own moon only without ours. The drawing of the phase is a
  function that both use.
- `frontend/src/viewer/sun-fx.ts`: its strand and its tags are for the moon too. A long time in
  a tag gets a smaller letter.
- `frontend/src/viewer/viewer3d.ts`: at night, the patches of the sun are for the moon
  (`frontend/src/viewer/sky-light.ts`). The card option `moonlight: false` stops this.
- `frontend/src/i18n.ts`, `frontend/lang/pt.json`: the names of the phases, in English, German,
  and Portuguese. Another language shows the English names.

### Corrections in the original code

- `frontend/src/timetravel/entry.ts`, `frontend/src/timetravel/entry.test.ts`: time travel is
  read-only from its first moment. Before, the map had the present while the history loaded or
  after an error, and the menu of a wall switch with two buttons really switched.
- `frontend/src/screens-live.ts`, `frontend/src/presence.ts`,
  `frontend/src/components/quick-menu.ts`, `frontend/src/components/room-panel.ts`: a cover, a
  camera, and a person get their picture only from Home Assistant (`frontend/src/picture.ts`).
- `frontend/src/energy.ts`: the day of a curve can start at the midnight of another time zone.
- `frontend/src/viewer/pace.ts`, `frontend/src/viewer/pace.test.ts`,
  `frontend/src/viewer/viewer3d.ts`: with `quality: auto`, a device that was slow one time keeps
  the low resolution for one day. Before, it kept it forever.
- `custom_components/neonplan3d/schema.py`, `tests/test_schema.py`: a floor can have 3000 pieces of
  furniture. Before, the limit was 1000.
- `frontend/build.mjs`: writes the licenses of the packages that are in the built files. The limit
  of the 3D file is 950 KB.

## Import a new version of the original

1. Clone the original at the new tag, outside this repo.
2. Copy `scripts/import_upstream.py` outside this repo. Then run
   `git switch upstream && python3 COPY CHECKOUT`.
3. Read `git status` and the full diff. Then add the files and commit.
4. Run `git switch main && git merge upstream`.
5. Correct this document, and run `just ci`.
