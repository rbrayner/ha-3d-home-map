# Problems and solutions

| Problem | Solution |
|---|---|
| The card shows `Custom element doesn't exist` | Load the page again without the cache. In the app, reset the frontend cache. |
| The card shows an error such as `energy_panel.price …` | The option after the point is wrong. The text says what it must be. |
| There is no button **Time travel** | Set `time_travel: true`. |
| Time travel has no data for a day | The recorder does not have it: see [its days](time-travel.md#the-days-of-the-recorder). |
| Time travel shows other hours than your home | See [the time zone](time-travel.md#the-time-zone). |
| The energy panel has no curve | The sensor of `power` needs `state_class: measurement`. |
| The energy panel has no cost | Give `price` or `cost_today`. Home Assistant or `currency` must have a currency. |
| A value is not in the energy panel | The sensor is not available, or its unit is not in [the list](card-options.md#energy_panel). |
| There is no moon | The map shows the moon only while it is above the horizon. Home Assistant needs the location of your home. Also look for `moon: false`, and for the setting of the plan that hides the arc of the sun. |
| The lines and the labels in the 3D view are not sharp | The device was slow while you turned the map, so the map uses a lower resolution for one day. Then it measures again. To keep the full resolution, set `quality: high`: it needs a faster device. |
| A media player has no cover | Its cover is only on another host: see [privacy](privacy.md#what-we-removed). |
| The robot has a problem | See [its guide](robot.md#problems-and-solutions). |

## Report a problem

[Open an issue](https://github.com/rbrayner/ha-3d-home-map/issues) here, not in the project of the
original author.

The page is public. Do not add a plan or a picture of your home, names, entity ids, addresses,
or keys. If you can, show the problem with [the demo house](install.md#build-it-yourself).
