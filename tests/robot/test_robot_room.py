"""The sensor and the select of robot_room in Home Assistant."""

from __future__ import annotations

import asyncio
from datetime import timedelta
from typing import Any

from homeassistant.core import HomeAssistant, State
from homeassistant.core_config import async_process_ha_core_config
from homeassistant.helpers.entity_component import async_update_entity
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant_custom_component.common import (
    async_fire_time_changed,
    mock_restore_cache_with_extra_data,
)

from .conftest import ATTIC, MAP, NO_TASK, STUDIO, VACUUM, Robot

SENSOR = "sensor.room_of_the_robot"
SELECT = "select.cleanings_of_the_app"
CONFIG: dict[str, Any] = {
    "platform": "robot_room",
    "name": "Room of the robot",
    "unique_id": "room",
    "map_entity": MAP,
    "vacuum_entity": VACUUM,
}


async def add_sensor(hass: HomeAssistant, **extra: Any) -> None:
    assert await async_setup_component(hass, "sensor", {"sensor": [CONFIG | extra]})
    await hass.async_block_till_done()


def room(hass: HomeAssistant) -> str:
    return hass.states.get(SENSOR).state


def attribute(hass: HomeAssistant, name: str) -> Any:
    return hass.states.get(SENSOR).attributes[name]


async def test_the_room_of_the_robot(hass: HomeAssistant, robot: Robot) -> None:
    await add_sensor(hass, labels={"ATTIC": "Attic (Loft)"})
    assert room(hass) == "unknown", "xiaomi_vacuum is not ready"
    robot.connect()
    for place, name, why in (
        (None, "unknown", "no position"),
        ("studio", "Studio", "a room"),
        ("wall", "Studio", "a wall keeps the last room"),
        ("attic", "Attic (Loft)", "the label replaces the name"),
        ("nameless", "Attic (Loft)", "a room without a name keeps the last room"),
    ):
        await robot.go(place)
        assert room(hass) == name, why
    await robot.go("studio", y=5000)
    assert room(hass) == "Attic (Loft)", "outside the map keeps the last room"


async def test_another_version_of_xiaomi_vacuum(
    hass: HomeAssistant, robot: Robot, caplog: pytest.LogCaptureFixture
) -> None:
    await add_sensor(hass)
    robot.connect()
    cloud = robot.maps._cloud
    del robot.maps._cloud
    await robot.go("studio")
    await robot.go("studio")
    assert room(hass) == "unavailable"
    assert caplog.text.count("Cannot read the room of the robot") == 1
    robot.maps._cloud = cloud
    await robot.go("studio")
    assert room(hass) == "Studio", "it recovers"


@pytest.mark.parametrize(
    ("task", "rooms"),
    [
        ({"rooms": [ATTIC], "clean_mode": 3}, ["Attic"]),
        ({"user_define": {"user_data": [["mode", "mode_data"], [3, [STUDIO, ATTIC, 99]]]}}, ["Studio", "Attic"]),
        (NO_TASK, []),
        (None, []),
        ({"user_define": {"user_data": 1}}, []),
    ],
)
async def test_the_rooms_of_the_task(hass: HomeAssistant, robot: Robot, task: Any, rooms: list[str]) -> None:
    await add_sensor(hass)
    robot.connect()
    robot.properties[2, 40] = task
    await robot.go("studio")
    assert room(hass) == "Studio"
    assert attribute(hass, "task_rooms") == rooms


async def test_the_rooms_that_the_robot_did_not_enter(hass: HomeAssistant, robot: Robot) -> None:
    await add_sensor(hass)
    robot.connect()
    both = {"rooms": [STUDIO, ATTIC]}

    async def job(*steps: tuple[Any, str]) -> list[str]:
        for robot.properties[2, 40], place in steps:
            await robot.go(place)
        return attribute(hass, "missed_rooms")

    await job((NO_TASK, "studio"))
    assert await job((both, "wall"), (both, "studio")) == [], "the task continues"
    assert await job((None, "studio"), (both, "studio")) == [], "no answer is not the end"
    assert await job((NO_TASK, "studio")) == ["Attic"]
    assert await job((NO_TASK, "attic")) == ["Attic"], "the list stays until the next task"
    assert await job((both, "studio")) == []
    assert await job((both, "attic"), (NO_TASK, "studio")) == [], "it entered both"
    group = {"user_define": {"user_data": [["mode_data"], [[ATTIC]]]}}
    assert await job((group, "studio"), ({"rooms": [STUDIO]}, "studio"), (NO_TASK, "studio")) == ["Attic"]
    await job((both, "studio"))
    cloud, robot.maps._cloud = robot.maps._cloud, None
    await robot.go("studio")
    robot.maps._cloud = cloud
    assert await job((both, "studio"), (NO_TASK, "studio")) == [], "it does not judge a task after a lost map"


async def test_the_cleaned_rooms(hass: HomeAssistant, robot: Robot) -> None:
    await add_sensor(hass)
    robot.connect()
    await robot.go("studio")
    assert attribute(hass, "cleaned") == {}, "the robot does not clean"
    robot.cleaning()
    before = int(dt_util.utcnow().timestamp())
    robot.properties[2, 40] = {"rooms": [ATTIC]}
    await robot.go("studio")
    assert attribute(hass, "cleaned") == {}, "the robot only crosses this room"
    await robot.go("attic")
    assert list(attribute(hass, "cleaned")) == ["Attic"]
    assert before <= attribute(hass, "cleaned")["Attic"] <= before + 60


async def test_a_room_counts_after_a_minute_without_a_new_map(hass: HomeAssistant, robot: Robot, freezer: Any) -> None:
    await add_sensor(hass)
    robot.connect()
    robot.cleaning()
    await robot.go("studio")
    for _ in range(2):
        freezer.tick(timedelta(seconds=61))
        async_fire_time_changed(hass)
        await hass.async_block_till_done(wait_background_tasks=True)
    assert list(attribute(hass, "cleaned")) == ["Studio"]


async def test_a_restart_keeps_the_cleaned_rooms(hass: HomeAssistant, robot: Robot) -> None:
    # Also when the robot was not available at the stop: such a state has no attributes.
    mock_restore_cache_with_extra_data(hass, [(State(SENSOR, "unavailable"), {"cleaned": {"Attic": 1_000_000}})])
    await add_sensor(hass)
    assert attribute(hass, "cleaned") == {"Attic": 1_000_000}
    [entity] = [e for e in hass.data["sensor"].entities if e.entity_id == SENSOR]
    assert entity.extra_restore_state_data.as_dict() == {"cleaned": {"Attic": 1_000_000}}


async def test_without_a_vacuum_no_room_counts(hass: HomeAssistant, robot: Robot) -> None:
    config = {key: value for key, value in CONFIG.items() if key != "vacuum_entity"}
    assert await async_setup_component(hass, "sensor", {"sensor": [config]})
    robot.connect()
    robot.cleaning()
    robot.properties[2, 40] = {"rooms": [ATTIC]}
    await robot.go("attic")
    assert (room(hass), attribute(hass, "cleaned")) == ("Attic", {})


async def test_a_status_needs_a_vacuum(hass: HomeAssistant, robot: Robot) -> None:
    config = {key: value for key, value in CONFIG.items() if key != "vacuum_entity"}
    await async_setup_component(hass, "sensor", {"sensor": [config | {"status_entity": "sensor.text"}]})
    await hass.async_block_till_done()
    assert hass.states.get(SENSOR) is None


async def test_the_title_of_the_window_of_the_vacuum(hass: HomeAssistant, robot: Robot) -> None:
    from homeassistant.components.vacuum import StateVacuumEntity, VacuumActivity, VacuumEntityFeature

    class Vacuum(StateVacuumEntity):
        entity_id = "vacuum.window"
        _attr_should_poll = False
        _attr_supported_features = VacuumEntityFeature.PAUSE | VacuumEntityFeature.STATE
        _attr_activity = VacuumActivity.DOCKED

    await async_process_ha_core_config(hass, {})
    hass.states.async_set("sensor.text", "Washing the mop")
    await add_sensor(hass, vacuum_entity="vacuum.window", status_entity="sensor.text")
    assert await async_setup_component(hass, "vacuum", {})
    vacuum = Vacuum()
    await hass.data["vacuum"].async_add_entities([vacuum])
    await hass.async_block_till_done()
    plain = int(vacuum.supported_features)

    def shown() -> tuple[str, str | None, int]:
        state = hass.states.get("vacuum.window")
        return state.state, state.attributes.get("status"), state.attributes["supported_features"]

    assert shown() == ("docked", "Washing the mop", plain | 128)
    vacuum._attr_activity = VacuumActivity.CLEANING
    vacuum.async_write_ha_state()
    assert shown() == ("cleaning", "Washing the mop", plain | 128), "a new state keeps the text"
    hass.states.async_set("sensor.text", "unavailable")
    await hass.async_block_till_done()
    assert shown() == ("cleaning", None, plain), "without the text, the window is normal"


async def test_the_cleanings_and_the_schedules_of_the_app(hass: HomeAssistant, robot: Robot) -> None:
    robot.properties[2, 42] = {
        "user_labels": [
            {"id": 1, "name": "Daily", "room_ids": [ATTIC, STUDIO, 99]},
            {"id": 2, "name": "Night", "room_ids": [ATTIC]},
        ]
    }
    robot.properties[2, 19] = {
        "time_labels": [
            {"on": False, "week": 0, "time": 2590, "udef_id": 9},
            {"on": True, "week": 190, "time": 2068, "udef_id": 1},
        ]
    }
    config = {
        "platform": "robot_room",
        "name": "Cleanings of the app",
        "unique_id": "cleanings",
        "vacuum_entity": VACUUM,
    }
    assert await async_setup_component(hass, "select", {"select": [config]})
    await hass.async_block_till_done()

    async def update() -> State:
        await async_update_entity(hass, SELECT)
        return hass.states.get(SELECT)

    assert (await update()).state == "unavailable", "xiaomi_vacuum is not ready"
    robot.connect()
    state = await update()
    assert (state.state, state.attributes["options"]) == ("Daily", ["Daily", "Night"])
    assert state.attributes["cleanings"][0] == {"id": 1, "name": "Daily", "rooms": ["Attic", "Studio"], "missing": 1}
    assert state.attributes["schedules"] == [
        {"time": "08:20", "days": ["mon", "tue", "wed", "thu", "fri"], "cleaning": "Daily", "on": True},
        {"time": "10:30", "days": [], "cleaning": None, "on": False},
    ]
    await hass.services.async_call("select", "select_option", {"entity_id": SELECT, "option": "Night"}, blocking=True)
    assert (await update()).state == "Night", "an update keeps the option"
    robot.properties[2, 42]["user_labels"].pop()
    assert (await update()).state == "Daily", "the app deleted the option"
    good, robot.properties[2, 19] = robot.properties[2, 19], {"time_labels": [{}]}
    assert (await update()).state == "unavailable", "another format"
    robot.properties[2, 19] = good
    assert (await update()).state == "Daily", "it recovers"


async def test_a_lost_answer_does_not_make_the_task_the_whole_home(
    hass: HomeAssistant, robot: Robot, freezer: Any
) -> None:
    robot.connect()
    robot.cleaning()
    robot.properties[2, 40] = {"rooms": [ATTIC]}
    await add_sensor(hass)
    await robot.go("studio")
    freezer.tick(90)
    robot.properties[2, 40] = None
    await robot.go("studio")
    assert attribute(hass, "task_rooms") == ["Attic"]
    assert attribute(hass, "cleaned") == {}, "the robot is only on its way"


async def test_a_late_answer_does_not_start_the_task_again(hass: HomeAssistant, robot: Robot) -> None:
    robot.connect()
    robot.cleaning()
    await add_sensor(hass)
    await robot.go("studio")
    client = robot.entry.runtime_data.client._client
    read, wait = client.get_properties, asyncio.Event()

    async def slow(wanted: Any) -> Any:
        client.get_properties = read
        old = await read(wanted)
        await wait.wait()
        return old

    robot.properties[2, 40] = {"rooms": [ATTIC, STUDIO]}
    client.get_properties = slow
    robot.maps._last_raw = {"robot": None}
    hass.states.async_set(MAP, "one", {})
    await asyncio.sleep(0)
    robot.properties[2, 40] = NO_TASK
    hass.states.async_set(MAP, "two", {})
    await asyncio.sleep(0)
    wait.set()
    await hass.async_block_till_done()
    assert attribute(hass, "task_rooms") == [], "the last map wins"
