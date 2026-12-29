# Changelog

A version has two parts: the version of the original, then ours. `4.3.1+home.2` is our second
release from NeonPlan 3D 4.3.1. [The changelog of the original](docs/upstream/CHANGELOG.md)
has the changes before ours.

## 4.3.1+home.9

- With a [rain sensor](https://github.com/rbrayner/ha-3d-home-map/blob/main/docs/card-options.md#the-rain-from-a-sensor)
  in the plan, the weather panel says the same as the map. Before, the panel had the rain of the
  forecast, also when the sensor was dry. Without a rain sensor, nothing changes.
- The map follows the rain sensor also when the rain warning is off.

`robot_room.zip` has no change.

## 4.3.1+home.8

- The moon moves each minute. Before, it moved only when an entity of the plan changed.
- The map shows the moon and its way only while the moon is above the horizon. Before, a faint moon
  was under the house.

`robot_room.zip` has no change.

## 4.3.1+home.7

- A floor can have 3000 pieces of furniture. Before, the limit was 1000, and a drawing with many
  small pieces was refused.

`robot_room.zip` has no change.

## 4.3.1+home.6

- A new item in the furniture library:
  [fairy lights](https://github.com/rbrayner/ha-3d-home-map/blob/main/docs/christmas-tree.md#the-fairy-lights).
  Strings of different lengths hang from a wire, with lights of four colors that blink while their
  outlet is on. You set the width, the height, and the place.
- The library has a section **Christmas**, with the tree and the fairy lights.
- The lights of the tree and the fairy lights are in four colors, or all in warm white.
- A light of the tree that is off is not drawn. Before, it was a black point.

`robot_room.zip` has no change.

## 4.3.1+home.5

- The weather is around the house: rain, snow, clouds at the top of the sky, and in a storm a weak
  light in the clouds with sometimes a thin bolt. It needs no pack.
  [`weather: false`](https://github.com/rbrayner/ha-3d-home-map/blob/main/docs/card-options.md#weather)
  stops it.
- The new option
  [`weather_panel`](https://github.com/rbrayner/ha-3d-home-map/blob/main/docs/card-options.md#weather_panel)
  shows the condition, the temperature outside and inside, and the next hours. You select the
  sensor of the inside.
- In time travel, the panel has the weather of that moment.

`robot_room.zip` has no change.

## 4.3.1+home.4

- A device that was slow for a short time, such as with an empty battery, does not keep the low
  resolution forever. The map measures it again after one day.
- The guide of the energy panel explains homes with one, two, and three phases.

`robot_room.zip` has no change.

## 4.3.1+home.3

- A lit TV can show a small moving scene in place of its plain light, with the new option
  [`tv_screens`](https://github.com/rbrayner/ha-3d-home-map/blob/main/docs/card-options.md#tv_screens):
  a volcano, a desert, a castle, a battle in space, a black hole, a sunset, an aquarium, a fire, or
  planets.

`robot_room.zip` has no change.

## 4.3.1+home.2

- A closed curtain of a thin fabric lets a part of the light in, with the new option
  [`sheer_covers`](https://github.com/rbrayner/ha-3d-home-map/blob/main/docs/card-options.md#sheer_covers).
- A curtain and a blackout at the same place are one window: a closed blackout now stops the sun,
  also when the curtain is open.
- At night, the moon shines through the windows, as strong as its phase. The option
  [`moonlight: false`](https://github.com/rbrayner/ha-3d-home-map/blob/main/docs/card-options.md#moonlight)
  stops it.
- The map shows the name of the phase of the moon, and how much of its disc is lit.

`robot_room.zip` has no change.

## 4.3.1+home.1

The first release, from NeonPlan 3D 4.3.1 by Mastershort. Tested with Home Assistant 2026.12.2.

- Time travel, up to 7 days, for lights, outlets, locks, temperatures, and the robot. It needs no
  key and no account, and it only shows: it switches nothing.
- No contact with the vendor or another host.
- An energy panel with your sensors, your currency, and your price.
- The rooms that a robot vacuum cleaned, in colors. A Xiaomi robot needs `robot_room.zip` too.
- The symbol of the robot is lit while its dock works, with the option `idle_states`.
- A Christmas tree with red, yellow, green, and blue lights that blink.
- The moon at its real place, with its rise and set.

Do you have the original? Read
[how to change](https://github.com/rbrayner/ha-3d-home-map/blob/main/docs/install.md#change-from-the-original-neonplan-3d).
