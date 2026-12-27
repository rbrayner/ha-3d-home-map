"""Sensor of the room where the robot vacuum is.

The robot does not tell its position on the local network. Its cloud map has the
position and the room of each cell, but xiaomi_vacuum only makes a picture of
it. This sensor reads the map that xiaomi_vacuum already has: no login, no
download, and no command to the robot.

Its attribute `task_rooms` has the rooms of the current cleaning, which the robot
tells on the local network. It is empty for the whole house, and without a task.
At the end of a task, `missed_rooms` has the rooms of the task that it never entered.
`cleaned` has the time of the last cleaning of each room (cleaned.py), for the map.

It uses private names of xiaomi_vacuum (_last_raw, _cloud, client._client), so read
them again before you change the pin of that component.

It can also put a text in the title of the window of the vacuum, which only
shows the state ("Docked"). The window shows the attribute `status` when the
entity has the feature STATUS. HA adds the attributes of its `customize` option
to each state, so this component changes them in memory (show_status).
"""

from datetime import timedelta
import json
import logging

from homeassistant.components.sensor import PLATFORM_SCHEMA as SENSOR_SCHEMA
from homeassistant.components.sensor import SensorEntity
from homeassistant.const import CONF_NAME, CONF_UNIQUE_ID
from homeassistant.core_config import DATA_CUSTOMIZE
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_track_state_change_event, async_track_time_interval
from homeassistant.helpers.restore_state import ExtraStoredData, RestoredExtraData, RestoreEntity
from homeassistant.util import dt as dt_util
import voluptuous as vol

from .cleaned import Cleaned
from .select import read

LOGGER = logging.getLogger(__name__)
CONF_MAP_ENTITY = "map_entity"
# (siid, piid) of the tested model (docs/robot.md): current-cleaning-config.
TASK = (2, 40)
CONF_LABELS = "labels"
CONF_VACUUM = "vacuum_entity"
CONF_STATUS = "status_entity"
# VacuumEntityFeature.STATUS: old in HA, and its window still reads it.
FEATURE_STATUS = 128
MINUTE = timedelta(minutes=1)


def _status_needs_vacuum(config):
    if CONF_STATUS in config and CONF_VACUUM not in config:
        raise vol.Invalid(f"{CONF_STATUS} needs {CONF_VACUUM}")
    return config


PLATFORM_SCHEMA = vol.All(
    SENSOR_SCHEMA.extend(
        {
            vol.Required(CONF_MAP_ENTITY): cv.entity_id,
            vol.Required(CONF_NAME): cv.string,
            vol.Required(CONF_UNIQUE_ID): cv.string,
            # Another text for the name of a room in the Mi Home app, in any case.
            vol.Optional(CONF_LABELS, default={}): {cv.string: cv.string},
            # The rooms count as cleaned only while this vacuum cleans.
            vol.Optional(CONF_VACUUM): cv.entity_id,
            # The state of this entity is the title of the window of vacuum_entity.
            vol.Optional(CONF_STATUS): cv.entity_id,
        }
    ),
    _status_needs_vacuum,
)


async def async_setup_platform(hass, config, async_add_entities, discovery_info=None):
    async_add_entities([RobotRoom(config)])
    if CONF_STATUS in config:
        vacuum, status = config[CONF_VACUUM], config[CONF_STATUS]

        async def changed(event):
            show_status(hass, vacuum, status)

        # The vacuum too: it can start after this component.
        async_track_state_change_event(hass, [vacuum, status], changed)
        show_status(hass, vacuum, status)


def show_status(hass, vacuum, status):
    """Copy the state of `status` to the attribute `status` of the vacuum."""
    component, text = hass.data.get("vacuum"), hass.states.get(status)
    entity = component.get_entity(vacuum) if component else None
    if entity is None:
        return
    extra = {}
    if text and text.state not in ("unknown", "unavailable"):
        extra = {"status": text.state, "supported_features": int(entity.supported_features or 0) | FEATURE_STATUS}
    # get() gives the same dict each time (it has a cache), and HA adds that
    # dict to each new state of the vacuum.
    custom = hass.data[DATA_CUSTOMIZE].get(vacuum)
    if {key: custom[key] for key in ("status", "supported_features") if key in custom} == extra:
        return
    for key in ("status", "supported_features"):
        custom.pop(key, None)
    custom.update(extra)
    entity.async_write_ha_state()


def room_id(map_data):
    """The id of the room below the robot, or None on a wall or a door."""
    robot = map_data.vacuum
    if robot is None:
        return None
    column = int((robot.x - map_data.origin_x) // map_data.resolution)
    row = int((robot.y - map_data.origin_y) // map_data.resolution)
    if not (0 <= column < map_data.width and 0 <= row < map_data.height):
        return None
    # A cell from 3 to 63 is a room; 0 to 2 is outside or floor without a room.
    value = map_data.pixels[row * map_data.width + column]
    return value if 3 <= value <= 63 else None


def known_rooms(data):
    return json.loads((data.coordinator.data or {}).get("room_information") or "{}").get("rooms", [])


def task_ids(config):
    """The ids of the rooms of the current cleaning.

    {"rooms": [15]} for chosen rooms. A cleaning of the Mi Home app has a table
    instead, and the last column of its second row has the ids of the current group.
    """
    if "rooms" in config:
        return [int(i) for i in config["rooms"]]
    header, values = (config.get("user_define", {}).get("user_data") or [[], []])[:2]
    return [int(i) for i in dict(zip(header, values, strict=False)).get("mode_data", [])]


def parse(map_format, raw, model, device_id):
    """The map data of a cloud map. Slow: run it in the executor."""
    from xiaomi_vacuum_sdk import MapRenderer, RenderOptions

    rendered = map_format.render(MapRenderer(RenderOptions(scale=1, border=0)), raw, model=model, device_id=device_id)
    return rendered.map_data if rendered else None


class Visits:
    """The rooms of a task that the robot did not enter, for example behind an obstacle."""

    def __init__(self):
        self.missed = []
        self._known = False  # True after a moment without a task: the next one is complete
        self._task, self._waiting = [], []

    def update(self, task, room):
        """`task` is None without an answer of the robot. `room` is None on a wall."""
        if task is None:
            return
        if not self._known:  # the task started before this component: do not judge it
            self._known = not task
            return
        if task and not self._task:
            self.missed, self._waiting = [], []
        # A cleaning of the Mi Home app has groups: a new list adds its rooms.
        self._waiting += [r for r in task if r not in self._task and r not in self._waiting]
        self._waiting = [r for r in self._waiting if r != room]
        if self._task and not task:
            self.missed, self._waiting = self._waiting, []
        self._task = task

    def lost(self):
        """The rooms are not known for a time: do not judge this task."""
        self._known, self._task, self._waiting = False, [], []


class RobotRoom(RestoreEntity, SensorEntity):
    """The name of the room. A wall or a door keeps the last room."""

    _attr_should_poll = False
    _attr_icon = "mdi:robot-vacuum"

    def __init__(self, config):
        self._map_entity = config[CONF_MAP_ENTITY]
        self._labels = {name.casefold(): label for name, label in config[CONF_LABELS].items()}
        self._attr_name = config[CONF_NAME]
        self._attr_unique_id = config[CONF_UNIQUE_ID]
        self._failed = False
        self._visits = Visits()
        self._vacuum = config.get(CONF_VACUUM)
        self._cleaned = Cleaned()
        self._room = None
        self._task = []
        self._updating = self._changed = False
        self._show()

    @property
    def extra_restore_state_data(self) -> ExtraStoredData:
        """HA keeps this after a restart, also when the sensor is not available."""
        return RestoredExtraData({"cleaned": self._cleaned.times})

    async def async_added_to_hass(self):
        if last := await self.async_get_last_extra_data():
            self._cleaned.restore(last.as_dict().get("cleaned"))
        # The state of the map picture changes with each new map. It also works
        # after a reload of xiaomi_vacuum, which makes new objects.
        self.async_on_remove(async_track_state_change_event(self.hass, [self._map_entity], self._map_changed))
        if self._vacuum:
            self.async_on_remove(async_track_time_interval(self.hass, self._minute, MINUTE, cancel_on_shutdown=True))
        await self._update()

    async def _minute(self, now):
        """The robot can clean a room for minutes without a new map."""
        if self._attr_available and self._count():
            self._show()
            self.async_write_ha_state()

    def _count(self):
        state = self.hass.states.get(self._vacuum) if self._vacuum else None
        cleaning = state is not None and state.state == "cleaning"
        return self._cleaned.update(self._room, self._task, cleaning, int(dt_util.utcnow().timestamp()))

    def _show(self):
        self._attr_extra_state_attributes = {
            "task_rooms": self._task,
            "missed_rooms": self._visits.missed,
            "cleaned": self._cleaned.times,
        }

    async def _map_changed(self, event):
        await self._update()

    async def _update(self):
        """One update at a time: a late answer must not replace a newer one."""
        self._changed = True
        if self._updating:
            return
        self._updating = True
        try:
            while self._changed:
                self._changed = False
                await self._read()
        finally:
            self._updating = False

    async def _read(self):
        task = await self._task_rooms()
        try:
            name = await self._room_name()
        except Exception:  # a new version of xiaomi_vacuum: never disturb HA
            if not self._failed:
                LOGGER.exception("Cannot read the room of the robot")
            self._failed, self._attr_available = True, False
            self._visits.lost()
        else:
            self._failed, self._attr_available = False, True
            if name is not None:
                name = self._room = self._attr_native_value = self._label(name)
            self._visits.update(task, name)
            # without an answer the task is the last one: an empty task means the whole home
            if task is not None:
                self._task = task
            self._count()
        self._show()
        self.async_write_ha_state()

    def _label(self, name):
        return self._labels.get(name.casefold(), name)

    def _data(self):
        registered = er.async_get(self.hass).async_get(self._map_entity)
        entry_id = registered.config_entry_id if registered else None
        entry = self.hass.config_entries.async_get_entry(entry_id) if entry_id else None
        return getattr(entry, "runtime_data", None)

    async def _task_rooms(self):
        """None without an answer: the last task then stays."""
        data = self._data()
        if data is None:
            return None
        try:
            ids = task_ids(await read(data.client, TASK))
            return [self._label(r["name"]) for r in known_rooms(data) if int(r["id"]) in ids]
        except Exception as error:
            LOGGER.debug("Cannot read the task of the robot: %r", error)
            return None

    async def _room_name(self):
        data = self._data()
        if data is None:  # xiaomi_vacuum is not ready
            return None
        raw, device = data.map_coordinator._last_raw, data.map_coordinator._cloud.device
        if raw is None or device is None:  # no map since the start of HA
            return None
        map_data = await self.hass.async_add_executor_job(
            parse, data.spec.map_format, raw, device.model, str(device.device_id)
        )
        room = room_id(map_data) if map_data else None
        return next((r["name"] for r in known_rooms(data) if room is not None and int(r["id"]) == room), None)
