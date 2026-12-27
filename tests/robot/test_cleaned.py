"""When a room counts as cleaned."""

from custom_components.robot_room.cleaned import Cleaned

START = 1_000_000


def test_a_room_of_the_task_counts_at_the_entry():
    cleaned = Cleaned()
    assert cleaned.update("Attic", ["Attic"], True, START)
    assert cleaned.times == {"Attic": START}


def test_a_room_that_is_not_in_the_task_never_counts():
    cleaned = Cleaned()
    for minute in range(5):
        assert not cleaned.update("Studio", ["Attic"], True, START + 60 * minute)
    assert cleaned.times == {}


def test_without_a_task_a_room_counts_after_a_minute():
    cleaned = Cleaned()
    assert not cleaned.update("Studio", [], True, START)
    assert not cleaned.update("Studio", [], True, START + 59)
    assert cleaned.update("Studio", [], True, START + 60)
    assert cleaned.times == {"Studio": START + 60}


def test_without_a_task_a_room_that_the_robot_crosses_does_not_count():
    cleaned = Cleaned()
    cleaned.update("Studio", [], True, START)
    cleaned.update("Attic", [], True, START + 40)
    cleaned.update("Studio", [], True, START + 80)
    assert cleaned.times == {}


def test_a_robot_that_does_not_clean_counts_no_room_and_no_minute():
    cleaned = Cleaned()
    assert not cleaned.update("Attic", ["Attic"], False, START)
    cleaned.update("Studio", [], False, START)
    assert not cleaned.update("Studio", [], True, START + 300)
    assert cleaned.times == {}


def test_the_time_moves_while_the_robot_stays_but_not_with_each_map():
    cleaned = Cleaned()
    cleaned.update("Attic", ["Attic"], True, START)
    assert not cleaned.update("Attic", ["Attic"], True, START + 5)
    assert cleaned.update("Attic", ["Attic"], True, START + 60)
    assert cleaned.times == {"Attic": START + 60}


def test_no_room_counts_nothing():
    assert not Cleaned().update(None, [], True, START)


def test_a_restart_keeps_the_times_and_ignores_other_values():
    cleaned = Cleaned()
    cleaned.restore({"Attic": START, "Studio": "x", "Hall": True})
    assert cleaned.times == {"Attic": START}
    cleaned.restore(None)
    assert cleaned.times == {"Attic": START}
