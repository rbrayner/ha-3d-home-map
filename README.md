# HA 3D Home Map

A live 3D floor plan of your home for Home Assistant: a panel and a dashboard card. It can replay the
last 7 days, and it never contacts a vendor.

![The demo house, with the energy panel, the sun, and the moon](docs/images/map.jpg)

**Based on [NeonPlan 3D](https://github.com/Mastershort/neonplan3d) by [@Mastershort](https://github.com/Mastershort) (MIT).**
The map, its editor, and time travel are the work of the original author. This is an
independent, modified copy, not the official product. If you like the map, support the original.

## What this project adds to NeonPlan 3D

| Feature | NeonPlan 3D 4.3.1 | This project |
|---|---|---|
| [Time travel](docs/time-travel.md), up to 7 days | With a Pro key | Included |
| [Privacy](docs/privacy.md) | Contacts its shop for a key, a trial, or a report | No contact, no key, no account |
| [Energy panel](docs/card-options.md#energy_panel): power, use, cost, forecast, one to three phases | Other energy views, some with a key | Your sensors, your currency, your price |
| [Weather around the house](docs/card-options.md#weather): rain, snow, clouds, lightning | With a Pro key | Included |
| [Weather panel](docs/card-options.md#weather_panel): outside, inside, the next hours | No | Your weather service, your sensor |
| [Rooms that the robot vacuum cleaned](docs/robot.md), in colors | No | Yes |
| [Christmas tree and fairy lights](docs/christmas-tree.md) that blink with their outlet | In a pack that needs an account | Included |
| [Light through a thin curtain](docs/card-options.md#sheer_covers), behind it a blackout | Each curtain is opaque | A weak light by day |
| [Scenes on a lit TV](docs/card-options.md#tv_screens) | A plain light | Nine small moving scenes, or the plain light |
| [The moon](docs/card-options.md#moon) | Right phase, invented place | Real place, rise and set, name of the phase, light through the windows |

The other Pro functions of the original stay locked here:
[the original has much more](#do-you-want-more-use-neonplan-3d).

## Requirements

- Home Assistant 2025.1 or newer, and a browser with WebGL.
- For the robot only: a Xiaomi robot with `xiaomi_vacuum`, or
  [a sensor of your own](docs/robot.md#a-robot-of-another-brand).

## Install

1. Download `neonplan3d.zip` from the [releases](https://github.com/rbrayner/ha-3d-home-map/releases),
   and [check it](docs/install.md#check-the-download).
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
  currency: USD
  price: 0.32
```

Do you already have NeonPlan 3D? Your plan and your cards stay:
[change from the original](docs/install.md#change-from-the-original-neonplan-3d).

## Guides

| Guide | Content |
|---|---|
| [Install](docs/install.md) | Check the download, change from the original, go back, update, build |
| [Card options](docs/card-options.md) | The energy panel, the weather, the moon, thin curtains, and the colors of the robot |
| [Time travel](docs/time-travel.md) | Use it, the days of the recorder, the time zone |
| [Robot vacuum](docs/robot.md) | Requirements, steps, another brand |
| [Christmas](docs/christmas-tree.md) | Put the tree and the fairy lights in the plan, link their outlets |
| [Privacy](docs/privacy.md) | What the map contacts, and how to check it |
| [Problems and solutions](docs/troubleshooting.md) | Common problems, and how to report one |
| [Manual of the original](docs/upstream/manual.md) | The editor, and each other option |

All options in one place: [`examples/card.yaml`](examples/card.yaml) and
[`examples/configuration.yaml`](examples/configuration.yaml).

## Do you want more? Use NeonPlan 3D

[**NeonPlan 3D**](https://github.com/Mastershort/neonplan3d) is the more complete product, and we
recommend it. This project adds only a few things to one of its versions. The original has:

- Pro add-ons, for example for energy, cameras, sound, cars, and the household.
- Many packs of furniture, vehicles, and plants, and free fun packs with pets and decorations.
- New versions first, with support from its author and a [community](https://community.neonplan.app).

To buy an add-on also pays for the work that this project stands on. Try
[its demo](https://neonplan3d.mastershort.de/).

## Thank you

- To [**@Mastershort**](https://github.com/Mastershort), for NeonPlan 3D, and for the decision to share it as open source. The house,
  the editor, the lights, and time travel are the author's ideas and work, and we only build on them.
- To [**@roquerodrigo**](https://github.com/roquerodrigo), for
  [ha-xiaomi-vacuum](https://github.com/roquerodrigo/ha-xiaomi-vacuum), which makes the rooms of
  the robot possible.
- To the people of [Home Assistant](https://www.home-assistant.io/),
  [three.js](https://threejs.org/), and [Lit](https://lit.dev/).

If this map is useful to you, thank them first: give the original a star, or buy an add-on.

## License

[MIT](LICENSE), the same as the original. [NOTICE.md](NOTICE.md) names each project that we use,
[the list of changes](docs/CHANGES_FROM_UPSTREAM.md) has each change to the original, and
[CHANGELOG.md](CHANGELOG.md) has our releases.

To work on the code, run `just setup` and `just ci`, and read [CLAUDE.md](CLAUDE.md).
