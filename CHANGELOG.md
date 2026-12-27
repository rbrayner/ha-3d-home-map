# Changelog

A version has two parts: the version of the original, then ours. `4.3.1+home.2` is our second
release from NeonPlan 3D 4.3.1. [The changelog of the original](docs/upstream/CHANGELOG.md)
has the changes before ours.

## 4.3.1+home.2

- A closed curtain of a thin fabric lets a part of the light in, with the new option
  [`sheer_covers`](https://github.com/rbrayner/ha-3d-home-map/blob/main/docs/card-options.md#sheer_covers).
- A curtain and a blackout at the same place are one window: a closed blackout now stops the sun,
  also when the curtain is open.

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
