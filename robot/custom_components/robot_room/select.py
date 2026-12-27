"""The custom cleanings and the schedules that the Mi Home app keeps in the robot.

The robot lets other programs read them, but not change them. This select reads
them every 5 minutes, and gives the names as its options. Its attributes have the
rooms of each cleaning and the schedules. To select an option starts nothing.

It uses private names of xiaomi_vacuum (client._client), so read them again
before you change the pin of that component.
"""

from datetime import timedelta
import json
import logging

from homeassistant.components.select import PLATFORM_SCHEMA, SelectEntity
from homeassistant.const import CONF_NAME, CONF_UNIQUE_ID
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import entity_registry as er
import voluptuous as vol

LOGGER = logging.getLogger(__name__)
SCAN_INTERVAL = timedelta(minutes=5)
CONF_VACUUM = "vacuum_entity"
# (siid, piid) of the tested model (docs/robot.md): user-define-sweep-cfg and order-clean.
CLEANINGS, SCHEDULES = (2, 42), (2, 19)
# The names that Home Assistant uses for the days in a condition.
DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]

PLATFORM_SCHEMA = PLATFORM_SCHEMA.extend(
    {
        vol.Required(CONF_VACUUM): cv.entity_id,
        vol.Required(CONF_NAME): cv.string,
        vol.Required(CONF_UNIQUE_ID): cv.string,
    }
)


async def async_setup_platform(hass, config, async_add_entities, discovery_info=None):
    async_add_entities([RobotCleanings(config)], True)


async def read(client, address):
    """One property of the robot, from the local network."""
    from xiaomi_vacuum_sdk import PropertyAddress

    values = await client._client.get_properties({"value": PropertyAddress(siid=address[0], piid=address[1])})
    return json.loads(values.get("value") or "{}")


def cleanings(config, rooms):
    """Name, rooms, and the number of rooms that the active map does not have."""
    return [
        {
            "id": label["id"],
            "name": label["name"],
            "rooms": [rooms[i] for i in label.get("room_ids", []) if i in rooms],
            "missing": sum(i not in rooms for i in label.get("room_ids", [])),
        }
        for label in config.get("user_labels", [])
    ]


def schedules(config, names):
    """The time is hour * 256 + minute. Bit 0 of the week is Sunday."""
    return [
        {
            "time": f"{label['time'] >> 8:02d}:{label['time'] & 255:02d}",
            "days": [day for bit, day in enumerate(DAYS) if label["week"] >> bit & 1],
            "cleaning": names.get(label.get("udef_id")),
            "on": bool(label["on"]),
        }
        for label in sorted(config.get("time_labels", []), key=lambda label: label["time"])
    ]


class RobotCleanings(SelectEntity):
    """The options are the custom cleanings of the Mi Home app."""

    _attr_icon = "mdi:playlist-play"
    _attr_available = False
    _attr_current_option = None

    def __init__(self, config):
        self._vacuum = config[CONF_VACUUM]
        self._attr_name = config[CONF_NAME]
        self._attr_unique_id = config[CONF_UNIQUE_ID]
        self._attr_options = []
        self._failed = False

    async def async_select_option(self, option):
        self._attr_current_option = option
        self.async_write_ha_state()

    async def async_update(self):
        registered = er.async_get(self.hass).async_get(self._vacuum)
        entry_id = registered.config_entry_id if registered else None
        entry = self.hass.config_entries.async_get_entry(entry_id) if entry_id else None
        data = getattr(entry, "runtime_data", None)
        if data is None:  # xiaomi_vacuum is not ready
            self._attr_available = False
            return
        try:
            known = json.loads((data.coordinator.data or {}).get("room_information") or "{}").get("rooms", [])
            saved = cleanings(await read(data.client, CLEANINGS), {int(r["id"]): r["name"] for r in known})
            times = schedules(await read(data.client, SCHEDULES), {c["id"]: c["name"] for c in saved})
        except Exception:  # no answer, or a new version of xiaomi_vacuum
            if not self._failed:
                LOGGER.exception("Cannot read the cleanings of the robot")
            self._failed, self._attr_available = True, False
            return
        self._failed, self._attr_available = False, True
        self._attr_options = list(dict.fromkeys(c["name"] for c in saved))
        if self._attr_current_option not in self._attr_options:
            self._attr_current_option = next(iter(self._attr_options), None)
        self._attr_extra_state_attributes = {"cleanings": saved, "schedules": times}
