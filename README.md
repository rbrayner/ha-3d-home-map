# HA 3D Home Map

A live 3D map of your home for Home Assistant. It can replay the last 7 days, and it never
contacts a vendor.

![The demo house with the energy panel, the sun, and the moon](docs/images/map.jpg)

> **Based on [NeonPlan 3D](https://github.com/Mastershort/neonplan3d) by Mastershort (MIT).**
> The map, its editor, its 3D view, and time travel are the work of the original author. This
> is an independent, modified copy. It is not the official product, and the original author
> does not support it. If you like the map, support the original. See the
> [credits](NOTICE.md) and [each change that we made](docs/CHANGES_FROM_UPSTREAM.md).

**Status:** there is no release yet. Until the first one, [build it yourself](docs/install.md#build-it-yourself).

## What this project adds to NeonPlan 3D

| Feature | NeonPlan 3D 4.3.1 | This project |
|---|---|---|
| [Time travel](docs/time-travel.md), up to 7 days | Needs a Pro key | Included, no key and no account |
| Contact with the vendor | Only for a key, a trial, or a report that you select | None. The code is not in the build. |
| [Energy panel](docs/card-options.md#energy_panel): power, use, cost, forecast, phases | Other energy views, some with a key | One panel, with your own sensors, currency, and price |
| [Rooms that the robot cleaned](docs/robot.md), in colors | No | Yes, for each robot that gives the times |
| [Robot Room](docs/robot.md): the room and the task of a Xiaomi robot | No | A second, optional component |
| [Christmas tree](docs/christmas-tree.md) with lights that blink | A tree in a free pack that needs a customer account | A tree of our own, included, linked to its outlet |
| [The moon](docs/card-options.md#moon) | Right phase, invented place | Right phase, real place, with its rise and set |
| Checks of the build | Its own tests | Tests, a real browser, secrets, code, dependencies, and licenses, for each change |

The other Pro functions of the original stay locked. If you want them, buy them from the
original author, for the original product.

## Privacy

- The map runs in your Home Assistant and in your browser. It sends nothing to the author of
  the original, to us, or to any other host.
- There is no usage report, no license check, no update check, and no remote font.
- Two checks prove it for each change: `just network` reads the source and the built files,
  and `just test-browser` opens the map in a browser and refuses each request to another host.
- To check it yourself, open the developer tools of your browser, then the network tab. Each
  request goes to your Home Assistant.

## Requirements

| For | You need |
|---|---|
| The map | Home Assistant 2025.1 or newer, a browser with WebGL, and an administrator to draw the plan |
| Time travel | The [recorder](https://www.home-assistant.io/integrations/recorder/), which Home Assistant has by default. It keeps 10 days. |
| The energy panel | A sensor for the power, in W or kW |
| The moon | The location of your home in Home Assistant |
| The robot | See [the list in its guide](docs/robot.md#requirements) |

## Install

1. Download `neonplan3d.zip` and `SHA256SUMS` from the
   [releases](https://github.com/rbrayner/ha-3d-home-map/releases).
2. Check the file: `shasum -a 256 --check --ignore-missing SHA256SUMS`.
3. Extract it into `config/custom_components/neonplan3d`.
4. Restart Home Assistant.
5. Open **Settings → Devices & services → Add integration**, and select **NeonPlan 3D**.

Result: the sidebar has the new page **NeonPlan 3D**. Draw your home there. The
[manual of the original](docs/upstream/manual.md) explains the editor.

The component keeps the name `neonplan3d`, so it replaces the original, and your plan stays.
[The install guide](docs/install.md) explains how to change from the original, go back,
update, and build.

## Quick start

Add this card to a dashboard. Only `type` is necessary.

```yaml
type: custom:neonplan3d-card
height: 600
time_travel: true
time_travel_range: 7d
controls: [walls, temperature]
```

Then add the energy panel, with your own sensors:

```yaml
type: custom:neonplan3d-card
energy_panel:
  power: sensor.example_power
  today: sensor.example_energy_today
  currency: EUR
  price: 0.32
```

[`examples/card.yaml`](examples/card.yaml) has each option of this project in one card.

## Guides

- [Install, update, go back, and build](docs/install.md)
- [Card options of this project](docs/card-options.md)
- [Time travel](docs/time-travel.md)
- [The robot vacuum](docs/robot.md)
- [The Christmas tree](docs/christmas-tree.md)
- [The manual of the original](docs/upstream/manual.md)

![Time travel: the rooms that the robot cleaned, one hour ago](docs/images/past.jpg)

## Problems and solutions

| Problem | Solution |
|---|---|
| The card shows `Custom element doesn't exist` | Load the page again without the cache. In the app, reset the frontend cache. |
| The card shows an error such as `energy_panel.price …` | The option after the point is wrong. The text says what it must be. |
| There is no button **Time travel** | Set `time_travel: true`. |
| Time travel has no data for a day | The recorder does not have it: see [the days of the recorder](docs/time-travel.md#the-days-of-the-recorder). |
| The energy panel has no curve | The sensor of `power` needs `state_class: measurement`. |
| The button **Cleaning** does nothing | See [the checks of the robot](docs/robot.md#problems-and-solutions). |

For another problem, [open an issue](https://github.com/rbrayner/ha-3d-home-map/issues). Do
not add private data. Do not report a problem of this copy to the original author.

## Develop

```bash
just setup   # one time: the dependencies and the Git hook
just ci      # each check, the same as GitHub Actions
```

Read [CLAUDE.md](CLAUDE.md) first. It has the rules of this repo, for people and for tools.

## License

[MIT](LICENSE). The copyright of the original stays with its author. [NOTICE.md](NOTICE.md)
names each project that we use.
