"""The integration contacts nobody: not after the start, and not with the data of an old installation."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed

from custom_components.neonplan3d.const import DOMAIN

OLD_KEY = "NP-ABCD-EFGH-2345-6789"


async def _start(hass: HomeAssistant) -> None:
    assert await async_setup_component(hass, "http", {})
    entry = MockConfigEntry(domain=DOMAIN, data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()


async def test_an_old_key_and_an_old_report_setting_send_nothing(
    hass: HomeAssistant, hass_storage: dict[str, Any], aioclient_mock
) -> None:
    for key, data in {
        "license": {"key": OLD_KEY, "licensee": "Anna", "catalog": [], "checked_at": None, "error": None},
        "diagnostics": {"enabled": True, "id": "x" * 32, "last_daily": 0},
    }.items():
        hass_storage[f"{DOMAIN}.{key}"] = {"version": 1, "minor_version": 1, "key": f"{DOMAIN}.{key}", "data": data}
    await _start(hass)
    # the original asks the shop up to 6 hours after the start, and then each day
    for hours in (1, 7, 25, 49):
        async_fire_time_changed(hass, dt_util.utcnow() + timedelta(hours=hours))
        await hass.async_block_till_done(wait_background_tasks=True)
    assert aioclient_mock.call_count == 0


@pytest.mark.parametrize(
    "command", ["license/get", "license/activate", "previews/get", "packs/install", "diagnostics/set"]
)
async def test_the_commands_of_the_shop_are_gone(hass: HomeAssistant, hass_ws_client, command: str) -> None:
    await _start(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/{command}"})
    assert (await client.receive_json())["error"]["code"] == "unknown_command"
