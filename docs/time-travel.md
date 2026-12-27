# Time travel

Time travel replays the past on the map: lights, outlets, doors, locks, blinds, temperatures,
the robot vacuum, and the energy panel. It only shows. A tap in the past switches nothing, also
while the history loads or when it fails.

![The map one hour ago](images/past.jpg)

It is a function of NeonPlan 3D. The original needs a Pro key for it. This project does not.

## Use it

1. Add the option to the card:

   ```yaml
   type: custom:neonplan3d-card
   time_travel: true
   time_travel_range: 7d
   time_travel_speed: 360
   ```

2. Tap **Time travel**. The frame of the map gets another color, and the bar has the events.
3. Move the bar, or tap an event. The button with a number changes the speed.
4. Tap **Live** to go back to now.

| Option | Values |
|---|---|
| `time_travel` | `true` shows the button |
| `time_travel_range` | `24h` (default) or `7d`. A wall tablet has 2 days without `7d`. |
| `time_travel_speed` | How many times faster than the clock: `60`, `360` (default), `900`, `3600`, or `14400` |

## The days of the recorder

The data comes from the recorder of Home Assistant. It keeps 10 days by default. To be sure of
7 days, set the number in `configuration.yaml`, then restart:

```yaml
recorder:
  purge_keep_days: 10
```

An entity that you exclude from the recorder has
no past.

## The time zone

The map has no option for this. It uses the time zone of your profile in Home Assistant, as each
other page does:

1. Select your name in the sidebar, then find **Time zone**.
2. Select the time zone of the server (your home), or of this device.

Use the server for a wall tablet with another clock, or when you travel. The energy panel always
starts its day at the midnight of the server, because its sensors do that too.

## What it does not show

- Persons, phones, and places. The integration refuses them, also when a card asks for them.
- An entity that the user of Home Assistant may not read.
- Pictures of cameras.
- A number between two means: a sensor with statistics has one value for each 5 minutes.
