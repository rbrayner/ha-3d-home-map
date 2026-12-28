# The robot vacuum

The map can show which rooms the robot cleaned, and when. There are two parts:

| Part | What it does |
|---|---|
| The card option [`cleaning`](card-options.md#cleaning) | Colors the floors. It works with each robot that has a sensor as [below](#a-robot-of-another-brand). |
| The component `robot_room` | Makes this sensor for a Xiaomi robot. It is optional. |

`robot_room` stands on the work of other people. The connection to the robot, the login, and
the map come from [ha-xiaomi-vacuum](https://github.com/roquerodrigo/ha-xiaomi-vacuum) and
[xiaomi-vacuum-sdk](https://github.com/roquerodrigo/xiaomi-vacuum-sdk) by roquerodrigo (MIT).
We do not copy or change them. Report a problem of the connection there.

## Requirements

| You need | Tested with |
|---|---|
| The integration `xiaomi_vacuum`, from its own repo | 2.20.0 |
| A robot that this integration supports, with a map | Model `xiaomi.vacuum.d109gl` |
| A name for each room, in the map of the Mi Home app | |

- `robot_room` reads internal data of `xiaomi_vacuum`, so another version can break it. Version
  3 is not tested. If the data is not there, the sensor is unavailable, and the robot
  continues to work.
- With another model, the current room can work. The rooms of the task, the custom cleanings,
  and the schedules use numbers of the tested model.

## What it reads

- The map that `xiaomi_vacuum` already has. `robot_room` has no login and downloads nothing.
- The task and the schedules, from the robot, on your local network.
- It never sends a command to the robot.

## Steps

1. Install `xiaomi_vacuum`, and add your robot.
   Result: there is an entity `vacuum.…` and an entity `image.…` with the map.
2. Download `robot_room.zip` from the
   [releases](https://github.com/rbrayner/ha-3d-home-map/releases), check it, and extract it
   into `config/custom_components/robot_room`.
3. Add this to `configuration.yaml`, with your own entities:

   ```yaml
   sensor:
     - platform: robot_room
       name: Robot room
       unique_id: robot_room
       map_entity: image.example_robot_map
       vacuum_entity: vacuum.example_robot
   ```

4. Restart Home Assistant.
   Result: `sensor.robot_room` has the name of the room where the robot is.
5. Start a cleaning. At its end, look at the attributes of the sensor in
   **Developer tools → States**.
   Result: `cleaned` has the rooms and their times.
6. Add the option `cleaning` to the card, as in [its guide](card-options.md#cleaning).
   Compare the names of the rooms: if they are not the same in the robot and in the map, use
   `rooms`.
   Result: the button **Cleaning** colors the floors.

The times start with the first cleaning after the installation. They stay after a restart.

## The colors

![The demo house with a color on the floor of each cleaned room](images/cleaning.jpg)

The picture shows the demo house with `hours: 24`, the default:

| Color | Meaning | In the picture |
|---|---|---|
| Magenta | The robot cleans this room now | Living room |
| Green | Cleaned a short time ago | Dining room, some minutes ago |
| Yellow | Half of `hours` | Kitchen, 12 hours ago |
| Orange | Between yellow and red | Hobby room, 18 hours ago |
| Red | Almost `hours` ago | Utility room, 23 and a half hours ago |
| None | Not cleaned in this time | Hallway, garage, and the other rooms |

The color changes slowly from green to red. The button **Cleaning** shows or hides the colors.

A room that the robot only crosses on its way is not a cleaned room.

## Options of `robot_room`

The sensor:

| Option | Value |
|---|---|
| `map_entity` | Necessary. The map: an `image` entity of `xiaomi_vacuum`. |
| `vacuum_entity` | The robot. `cleaned` needs it: a room counts only while the robot cleans. |
| `labels` | Another text for the name of a room |
| `status_entity` | An entity with a text that the window of the robot shows in place of its state. Needs `vacuum_entity`. |

Its attributes:

| Attribute | Value |
|---|---|
| `task_rooms` | The rooms of the current cleaning. Empty: the whole home, or no task. |
| `missed_rooms` | After a task: its rooms that the robot did not enter. Good for an alert. If you stop a task, the rooms that remain are here too. |
| `cleaned` | Each room, with the time of its last cleaning in seconds since 1970 |

There is also a list with the custom cleanings and the schedules of the Mi Home app. To select
one starts nothing.

```yaml
select:
  - platform: robot_room
    name: Robot cleanings
    unique_id: robot_cleanings
    vacuum_entity: vacuum.example_robot
```

The days of a schedule are `sun`, `mon`, `tue`, `wed`, `thu`, `fri`, and `sat`, the same as in
a condition of Home Assistant.

## A robot of another brand

You do not need `robot_room`. Make a sensor, for example with a template, that has:

| Part | Value |
|---|---|
| The state | The name of the room where the robot is |
| The attribute `cleaned` | `{"Kitchen": 1767225600, "Bedroom": 1767229200}`: a room, and seconds since 1970 |
| The attribute `task_rooms` | Optional: the list of the rooms of the current task |

## Problems and solutions

| Problem | Solution |
|---|---|
| The sensor is unavailable | Look at the `image` entity. If it has a map, look for `robot_room` in the log. The version of `xiaomi_vacuum` can be a different one. |
| The sensor has a room, and `cleaned` is empty | Wait for the end of one cleaning. Then check `vacuum_entity`. |
| `cleaned` has rooms, and the map has no color | The names are different: use `rooms`. Also check that the times are not older than `hours`. |
| There is no button | Add `cleaning` to `controls`, and set the option `cleaning`. |
