# HA 3D Home Map

A live 3D map of your home for Home Assistant. It can replay the last 7 days, and it never
contacts a vendor.

![The demo house, with the energy panel, the sun, and the moon](docs/images/map.jpg)

**Based on [NeonPlan 3D](https://github.com/Mastershort/neonplan3d) by Mastershort (MIT).**
The map, its editor, and time travel are the work of the original author. This is an
independent, modified copy, not the official product. If you like the map, support the original.

> **Status:** there is no release yet. Until then, [build it yourself](docs/install.md#build-it-yourself).

## What this project adds to NeonPlan 3D

| Feature | NeonPlan 3D 4.3.1 | This project |
|---|---|---|
| [Time travel](docs/time-travel.md), up to 7 days | With a Pro key | Included |
| [Privacy](docs/privacy.md) | Contacts its shop for a key, a trial, or a report | No contact, no key, no account |
| [Energy panel](docs/card-options.md#energy_panel): power, use, cost, forecast, phases | Other energy views, some with a key | Your sensors, your currency, your price |
| [Rooms that the robot vacuum cleaned](docs/robot.md), in colors | No | Yes |
| [Christmas tree](docs/christmas-tree.md) with lights that blink | In a pack that needs an account | Included |
| [The moon](docs/card-options.md#moon) | Right phase, invented place | Right phase, real place, rise and set |

The other Pro functions of the original stay locked. You can buy them from the original author,
for the original product.

## Requirements

- Home Assistant 2025.1 or newer, and a browser with WebGL.
- For the robot only: a Xiaomi robot with `xiaomi_vacuum`, or
  [a sensor of your own](docs/robot.md#a-robot-of-another-brand).

## Install

1. Download `neonplan3d.zip` from the [releases](https://github.com/rbrayner/ha-3d-home-map/releases).
2. Extract it into `config/custom_components/neonplan3d`, and restart Home Assistant.
3. Open **Settings → Devices & services → Add integration**, and select **NeonPlan 3D**.
4. Open **NeonPlan 3D** in the sidebar, and draw your home.
5. Add a card to a dashboard:

```yaml
type: custom:neonplan3d-card
time_travel: true
time_travel_range: 7d
energy_panel:
  power: sensor.example_power
  today: sensor.example_energy_today
  currency: EUR
  price: 0.32
```

Do you already have NeonPlan 3D? Your plan and your cards stay:
[change from the original](docs/install.md#change-from-the-original-neonplan-3d).

## Guides

| Guide | Content |
|---|---|
| [Install](docs/install.md) | Check the download, change from the original, go back, update, build |
| [Card options](docs/card-options.md) | The energy panel, the moon, and the colors of the robot |
| [Time travel](docs/time-travel.md) | Use it, the days of the recorder, the time zone |
| [Robot vacuum](docs/robot.md) | Requirements, steps, another brand |
| [Christmas tree](docs/christmas-tree.md) | Put it in the plan, link its outlet |
| [Privacy](docs/privacy.md) | What the map contacts, and how to check it |
| [Problems and solutions](docs/troubleshooting.md) | Common problems, and how to report one |
| [Manual of the original](docs/upstream/manual.md) | The editor, and each other option |

All options in one place: [`examples/card.yaml`](examples/card.yaml) and
[`examples/configuration.yaml`](examples/configuration.yaml).

## Credits and license

[MIT](LICENSE). [NOTICE.md](NOTICE.md) names NeonPlan 3D and each other project that we use.
[Each change to the original](docs/CHANGES_FROM_UPSTREAM.md) is in a list. To work on the
code, run `just setup` and `just ci`, and read [CLAUDE.md](CLAUDE.md).
