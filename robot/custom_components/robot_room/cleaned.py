"""When the robot cleaned each room."""

from __future__ import annotations

from collections.abc import Collection
from typing import Any

MINUTE = 60


class Cleaned:
    """The time of the last cleaning of each room, in seconds since 1970.

    A room of the task counts as soon as the robot enters it: a small room takes
    less than a minute. Without the rooms of a task (the whole home), a room counts
    after a minute: a robot that only crosses a room does not clean it.
    """

    def __init__(self) -> None:
        self.times: dict[str, int] = {}
        self._room: str | None = None
        self._since: int | None = None

    def restore(self, times: Any) -> None:
        """The times before a restart. Another kind of value has no effect."""
        if isinstance(times, dict):
            self.times |= {room: time for room, time in times.items() if type(time) is int}

    def update(self, room: str | None, task: Collection[str], cleaning: bool, now: int) -> bool:
        """What the robot does now. True when a time changed."""
        if not cleaning or room is None:
            self._room = self._since = None
            return False
        if room != self._room or self._since is None:
            self._room, self._since = room, now
        counts = room in task if task else now - self._since >= MINUTE
        # The robot gives a new map every few seconds: one step each minute is enough.
        if not counts or now - self.times.get(room, 0) < MINUTE:
            return False
        self.times = self.times | {room: now}
        return True
