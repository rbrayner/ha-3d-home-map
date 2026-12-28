"""Each example that a person can copy is correct."""

import json
from pathlib import Path
import re
import subprocess
import textwrap

import pytest
import yaml

from robot.custom_components.robot_room import select, sensor

ROOT = Path(__file__).parents[1]
BLOCKS = [
    (doc.name, yaml.safe_load(textwrap.dedent(block)))
    for doc in [ROOT / "README.md", *sorted((ROOT / "docs").glob("*.md"))]
    for block in re.findall(r"^ *```yaml\n(.*?)^ *```", doc.read_text(), re.MULTILINE | re.DOTALL)
]
CARDS = [("card.yaml", yaml.safe_load((ROOT / "examples/card.yaml").read_text()))] + [
    b for b in BLOCKS if isinstance(b[1], dict) and b[1].get("type") == "custom:neonplan3d-card"
]
CONFIGS = [("configuration.yaml", yaml.safe_load((ROOT / "examples/configuration.yaml").read_text()))] + [
    b for b in BLOCKS if isinstance(b[1], dict) and b[1].keys() & {"sensor", "select", "recorder"}
]

# The functions that the card itself uses, and the names of its options.
CHECK = """
import { readFileSync } from "node:fs";
import { cleaningOptions } from "./src/cleaned.ts";
import { energyPanelOptions } from "./src/energy-panel.ts";
import { weatherPanelOptions } from "./src/weather-panel.ts";
const card = JSON.parse(process.argv[1]);
cleaningOptions(card.cleaning);
energyPanelOptions(card.energy_panel);
weatherPanelOptions(card.weather_panel);
const source = readFileSync("src/card-config.ts", "utf8");
const known = (key) => key === "type" || source.includes(`  ${key}?: `);
const unknown = Object.keys(card).filter((key) => !known(key));
if (unknown.length) throw new Error(`unknown options: ${unknown}`);
"""


@pytest.mark.parametrize(("name", "card"), CARDS)
def test_card(name, card):
    result = subprocess.run(
        ["node", "--input-type=module-typescript", "-e", CHECK, json.dumps(card)],
        cwd=ROOT / "frontend",
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0, f"{name}: {result.stderr}"


@pytest.mark.parametrize(("name", "config"), CONFIGS)
def test_configuration(name, config):
    platforms = [
        (schema, item)
        for domain, schema in (("sensor", sensor), ("select", select))
        for item in config.get(domain, [])
        if item["platform"] == "robot_room"
    ]
    assert platforms or "recorder" in config, name
    for module, item in platforms:
        module.PLATFORM_SCHEMA(item)


def test_there_are_examples():
    assert len(CARDS) >= 4
    assert len(CONFIGS) >= 4
