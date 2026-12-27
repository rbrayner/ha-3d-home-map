"""A robot without a robot: fakes for xiaomi_vacuum and its SDK, with an invented map."""

from __future__ import annotations

import json
import sys
from types import ModuleType
from types import SimpleNamespace as NS
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

VACUUM = "vacuum.example"
MAP = "image.example_map"
STUDIO, WALL, ATTIC, NAMELESS = 43, 255, 48, 60
ROOMS = [{"id": STUDIO, "name": "Studio"}, {"id": ATTIC, "name": "Attic"}]
# Where the robot stands on the map, in mm: four cells of 50 mm in a row.
AT = {"studio": -90, "wall": -40, "attic": 10, "nameless": 60}
NO_TASK: dict[str, Any] = {"clean_mode": 1}


class Robot:
    """The answers of the robot, and its map."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.properties: dict[tuple[int, int], Any] = {(2, 40): NO_TASK}
        self.maps = NS(_last_raw=None, _cloud=NS(device=NS(model="model", device_id=7)))
        self.entry = MockConfigEntry(domain="xiaomi_vacuum", entry_id="robot")
        self.entry.add_to_hass(hass)
        registry = er.async_get(hass)
        for entity_id in (MAP, VACUUM):
            domain, name = entity_id.split(".")
            registry.async_get_or_create(
                domain, "xiaomi_vacuum", name, config_entry=self.entry, suggested_object_id=name
            )

    def connect(self) -> None:
        """xiaomi_vacuum is ready."""
        self.entry.runtime_data = NS(
            map_coordinator=self.maps,
            spec=NS(map_format=NS(render=self._render)),
            client=NS(_client=NS(get_properties=self._get)),
            coordinator=NS(data={"room_information": json.dumps({"rooms": ROOMS})}),
        )

    def cleaning(self, on: bool = True) -> None:
        self.hass.states.async_set(VACUUM, "cleaning" if on else "docked")

    async def go(self, place: str | None, y: int = 10) -> None:
        """A new map, with the robot in a place."""
        self.maps._last_raw = {"robot": None if place is None else NS(x=AT[place], y=y)}
        self.hass.states.async_set(MAP, "map", {"count": id(self.maps._last_raw)}, force_update=True)
        await self.hass.async_block_till_done()

    async def _get(self, wanted: dict[str, tuple[int, int]]) -> dict[str, str]:
        [(key, address)] = wanted.items()
        value = self.properties[address]
        if value is None:
            raise TimeoutError
        return {key: json.dumps(value)}

    def _render(self, renderer: Any, raw: Any, *, model: str, device_id: str) -> Any:
        assert (model, device_id) == ("model", "7")
        pixels = bytes([0] * 4 + [STUDIO, WALL, ATTIC, NAMELESS])
        size = {"width": 4, "height": 2, "origin_x": -100.0, "origin_y": -50.0, "resolution": 50.0}
        return NS(map_data=NS(**size, pixels=pixels, vacuum=raw["robot"]))


@pytest.fixture
def robot(hass: HomeAssistant, monkeypatch: pytest.MonkeyPatch) -> Robot:
    sdk: Any = ModuleType("xiaomi_vacuum_sdk")
    sdk.MapRenderer = lambda options: options
    sdk.RenderOptions = lambda **options: options
    sdk.PropertyAddress = lambda siid, piid: (siid, piid)
    monkeypatch.setitem(sys.modules, "xiaomi_vacuum_sdk", sdk)
    return Robot(hass)
