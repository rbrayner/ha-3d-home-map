# Card options of this project

The card is `custom:neonplan3d-card`. The [manual of the original](upstream/manual.md#8-the-dashboard-card)
explains its other options. The options on this page are only in this project, except time
travel, which has [its own guide](time-travel.md). Write them in the YAML editor of the card.
The visual editor has only the button **Cleaning**.

A wrong option shows an error that names it. All names in the examples are invented.

## `energy_panel`

A panel with the use and the cost of energy. It only reads. No sensor has a default: give the
ones that you have. Only `power` is necessary, and a value without a sensor is not in the panel.

```yaml
type: custom:neonplan3d-card
energy_panel:
  power: sensor.example_power
  today: sensor.example_energy_today
  month: sensor.example_energy_month
  forecast: sensor.example_bill_forecast
  compare: sensor.example_change_from_last_month
  phases:
    - sensor.example_phase_1
    - sensor.example_phase_2
    - sensor.example_phase_3
  currency: USD
  price: 0.32
  navigate: /energy
```

| Option | Value |
|---|---|
| `power` | The power now, in W or kW. With `state_class: measurement`, the panel also has the curve and the peak of the day. |
| `today`, `month` | The energy of today and of this month, in Wh, kWh, MWh, GWh, MJ, or GJ. A sensor with another unit is not in the panel. |
| `cost_today`, `cost_month` | The cost, if you have a sensor for it. It has priority over `price`. |
| `price` | The price of 1 kWh: a number, or a sensor. The cost is the energy times the price. The unit of the sensor can be `EUR/kWh`, `ct/kWh`, or `EUR/MWh`, with each currency. |
| `currency` | The code of the currency, such as `EUR`, `USD`, or `BRL`. Default: the currency of Home Assistant. If the unit of a cost sensor is a code, that code has priority. |
| `forecast` | The forecast of the bill, or of the energy of the month |
| `compare` | The difference from the last month. The panel shows its sign. |
| `phases` | Only for a home with two or three phases: the power of each one, in W or kW. The longest bar is the largest one. |
| `navigate` | A page of Home Assistant that a tap on the panel opens |

- **One phase:** leave `phases` out. `power` has all of the use, and the panel has no bars.
- **Two phases, or a split phase** (the two 120 V legs of a home in the US): give two sensors.
- **Three phases:** give three sensors.
- **The voltage** (110, 127, 220, 230, 240 V) makes no difference: the panel shows power and energy,
  not volts. If your meter gives only volts and amperes, make a template sensor in W first.
- The name of each bar is the name of its sensor in Home Assistant.
- `price` is one price. If your price changes in the day, or has a fixed part, use
  `cost_today` and `cost_month`.
- If a sensor is not available, its value is not in the panel. The panel never uses another one.
- In time travel, the panel has the values of that moment.
- On a card narrower than 700 px, the panel starts with only the power. Tap it to open it. The
  phone view of the card does not have it.

## `weather_panel`

The weather and the temperature, at the top left. Closed, the panel has the condition, the
temperature outside, and the temperature inside. A tap opens it: the humidity, the wind, and the
next five hours.

![A storm around the demo house, and the weather panel](images/weather.jpg)

```yaml
type: custom:neonplan3d-card
weather_entity: weather.example_home
weather_panel:
  inside: sensor.example_living_room_temperature
  inside_name: Living room
```

| Option | Value |
|---|---|
| `inside` | The sensor of the temperature inside. Without it, the panel has only the outside. |
| `inside_name` | Its name in the panel. Default: the name of the sensor. |
| `outside` | Your own sensor of the temperature outside. It has priority over the weather entity. |

- `weather_panel: true` shows the panel without a sensor.
- With [a rain sensor](#the-rain-from-a-sensor), the condition has the measured rain.
- The condition and the next hours come from `weather_entity`. Default: the entity of the plan, or the
  first weather entity of Home Assistant.
- **Which service is it?** The one that you add to Home Assistant, for example
  [Met.no](https://www.home-assistant.io/integrations/met/), the Norwegian weather institute. It
  gives a forecast for the location of your home, not a measurement. Home Assistant contacts the
  service. The map does not.
- The next hours need a service with an hourly forecast. Without one, the panel does not have them.
- In time travel, the panel has the values of that moment, and no forecast.
- The phone view of the card does not have the panel.

## `weather`

The weather is also around the house. In the original, this needs a paid add-on.

| Condition in Home Assistant | On the map |
|---|---|
| `cloudy`, `partlycloudy` | Clouds at the top of the sky, and less light from the sun |
| `rainy`, `pouring`, `hail` | Rain |
| `snowy`, `snowy-rainy` | Snow, and rain with it for the second |
| `lightning`, `lightning-rainy` | A weak light in the clouds, and sometimes a thin bolt far away |
| `fog` | Fog on the ground. Set it to on in the editor first. |
| `windy`, `windy-variant` | The rain, the snow, and the clouds move faster |

### The rain from a sensor

The weather entity is often a forecast for a large area. So the map can have rain while your home is
dry. If you have a sensor that measures the rain, select it in the editor: **Settings → Rain from your
own weather station**. This is the setting `rain_entity` of the plan, not an option of the card.

| Your sensor | On the map |
|---|---|
| A `binary_sensor` for rain or moisture | Rain while it is on |
| A `sensor` with a rate, in mm/h or in/h | Rain above 0.1 mm/h. More rain with a higher rate. |
| None (the default), or the sensor is not available | The weather entity decides |

- The sensor can be a rain gauge at home, or a public station near you: each integration of Home
  Assistant that gives one of these two sensors is good. The map contacts no host for it.
- A gauge often gives the rain of 10 minutes, in mm. Multiply it by 6 to get mm/h, for example with a
  template sensor.
- Make the sensor not available when its last report is old. Then the weather entity decides again.
- The weather panel says the same as the map. If the sensor is dry and the forecast is "Rainy", the
  panel has "Cloudy". If the sensor measures rain, the panel has the rain too.
- The sensor decides only the rain. The snow, the fog, the clouds, the lightning, and the next hours of
  the panel stay from the weather entity. When the sensor measures rain, the sky is also cloudy.

### Stop the weather

`weather: false` stops all of this (default: `true`). In the editor, **Settings → Weather effects in
3D** stops each effect alone. With `quality: low`, or on a slow device, only the clouds stay, and
they do not move. A device that asks for less motion has no lightning.

## `moon`

The moon is at its real place over the house, in its phase. A silver line is its way, from its
rise to its set. The bright part of the line is behind the moon, and the weak part is before it.
In the light looks, the line has one color. The moon moves each minute.

The map shows the moon and its line only while the moon is above the horizon. This can also be
in the morning or by day: a waning moon rises late, and sets after the sunrise.

At the moon is the name of its phase, and how much of its disc is lit: `Waning gibbous · 80%`.

![The moon after its rise](images/moon.jpg)

The map calculates this from the date and the location of your home in Home Assistant. It asks
no other host. The error is less than half a degree. Near the poles, the moon can have no rise
or no set for days. In time travel, the moon is where it was.

```yaml
type: custom:neonplan3d-card
moon: false
```

`moon: false` hides it (default: `true`). If the plan hides the arc of the sun, or Home Assistant
has no location, the sky has the simple moon of the original: the right phase, not the real place.

## `moonlight`

At night, the moon shines through the windows on its side of the house, as a weak blue patch on
the floor. Its light follows its phase: a full moon gives the most, a half moon one half, and a new
moon nothing. Clouds make it weaker. Curtains and blackouts stop it as they stop the sun
([`sheer_covers`](#sheer_covers)).

The light is stronger than in reality, so that you can see it. On a floor of a light color it is
almost not visible.

```yaml
type: custom:neonplan3d-card
moonlight: false
```

`moonlight: false` stops it (default: `true`). It is also off when the plan hides the sunlight
through the windows, or when the moon is not at its real place.

## `idle_states`

In the editor, an item can have a sensor as its **Extra value at the symbol**. With this option, that
sensor also decides the color of the symbol: it is lit in each state that is not in the list.

A robot vacuum needs this, because it is "docked" while its dock washes or dries the mop:

```yaml
type: custom:neonplan3d-card
idle_states:
  sensor.example_robot_status: ["On the dock"]
```

Write the states as in **Developer tools → States**, in quotes. An unavailable sensor is not lit.
Without the option, the item itself decides, as in the original.

## `sheer_covers`

A closed curtain of a thin fabric lets a part of the light in. Name its cover, and that part from
`0.01` to `1`:

```yaml
type: custom:neonplan3d-card
sheer_covers:
  cover.example_curtain: 0.3
```

By day the fabric is bright, and the sun makes a weak patch on the floor. A cover that is not in
the list is opaque, as in the original.

For a curtain with a blackout behind it, draw two windows at the same place, each with its own
cover. The light must pass both:

| Blackout | Curtain | The light in the room |
|---|---|---|
| Closed | Open or closed | None |
| Open | Closed | Weak |
| Half open | Closed | Weak, only through the open half |
| Open | Open | All |

The patch of the sun is there only while the sun is on the side of the window.

## `tv_screens`

A lit TV shows a plain light, as in the original. With this option, it shows a small moving scene:

![A TV with the scene black_hole](images/tv.jpg)

```yaml
type: custom:neonplan3d-card
tv_screens: random
```

| Value | The screen |
|---|---|
| `glow` | The plain light (default) |
| `random` | Each scene of this table, by chance, for one minute each |
| `films` | By chance: `volcano`, `desert`, `castle`, `space_battle`, `black_hole` |
| `volcano` | A volcano at night, a dark tower, and a group that walks along a ridge |
| `desert` | Dunes under two moons, and a giant worm |
| `castle` | A castle at a lake, candles in the air, and a flight on a broom |
| `space_battle` | A big ship over a planet, and small ones that fire |
| `black_hole` | A black hole with its ring of light, and a ship that turns |
| `landscape` | A sunset at the sea |
| `aquarium` | Fish, plants, and bubbles |
| `fireplace` | A fire |
| `planets` | A planet with a ring, and its moons |

To give each TV its own value, name its media player. A TV that is not in the list keeps the
plain light:

```yaml
tv_screens:
  media_player.example_living_room: films
  media_player.example_bedroom: aquarium
```

- The item of the TV in the plan needs a media player as its entity. It must be on.
- The scene is not what the TV really shows. The map draws it from the time, and loads no file.
- The scenes for films are drawings of our own. They have no picture, name, or figure of a film.
- A screen outside the view stands still, and also one in a hidden page. If the device asks for
  reduced motion, the scene never moves.

## `cleaning`

The color of each floor says how long ago the robot cleaned it. The [guide of the
robot](robot.md) has the steps, and [a picture of the colors](robot.md#the-colors).

```yaml
type: custom:neonplan3d-card
controls: [walls, temperature, cleaning]
cleaning:
  sensor: sensor.example_robot_room
  vacuum: vacuum.example_robot
  hours: 24
  rooms:
    Living room: [Lounge, Hallway]
  colors:
    now: "#f21aff"
    fresh: "#4de680"
    middle: "#ffd94d"
    old: "#ff4040"
```

| Option | Value |
|---|---|
| `sensor` | Necessary. The room where the robot is, with the attribute `cleaned`. |
| `vacuum` | The robot. With it, the room of the current cleaning has its own color. |
| `hours` | After this time, a room has no color. Default: `24`. |
| `rooms` | A room of the map, and the names that the robot uses for it. A room with the same name in both does not need this. Two rooms of the map with one name always have the same color. |
| `colors` | `now`, `fresh`, `middle` (half of the time), and `old` (all of the time), as `"#rrggbb"` |

`cleaning` in `controls` shows the button. To start the card with the colors, set
`heatmap: cleaning`.
