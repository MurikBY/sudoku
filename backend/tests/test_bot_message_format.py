from datetime import UTC, datetime, timedelta, timezone

import pytest

from app.models.enums import Language
from app.services.bot_message_format import (
    bot_display_name,
    build_start_message,
    format_game_when,
)

NEW_YEAR = datetime(2027, 1, 1, 0, 5, tzinfo=UTC)
NEW_YEARS_EVE = datetime(2026, 12, 31, 23, 59, tzinfo=UTC)


@pytest.mark.parametrize(
    ("language", "january", "december"),
    [
        (Language.en, "1 Jan 2027, 00:05 UTC", "31 Dec 2026, 23:59 UTC"),
        (Language.be, "1 студз. 2027, 00:05 UTC", "31 снеж. 2026, 23:59 UTC"),
        (Language.uk, "1 січ. 2027, 00:05 UTC", "31 груд. 2026, 23:59 UTC"),
    ],
)
def test_format_game_when_names_the_first_and_last_month(
    language: Language,
    january: str,
    december: str,
) -> None:
    assert format_game_when(NEW_YEAR, language) == january
    assert format_game_when(NEW_YEARS_EVE, language) == december


def test_format_game_when_converts_to_utc() -> None:
    new_york_evening = datetime(2026, 12, 31, 23, 30, tzinfo=timezone(timedelta(hours=-5)))
    assert format_game_when(new_york_evening, Language.en) == "1 Jan 2027, 04:30 UTC"


def test_format_game_when_writes_the_day_without_a_leading_zero() -> None:
    assert format_game_when(datetime(2026, 12, 7, 9, 3, tzinfo=UTC), Language.be) == (
        "7 снеж. 2026, 09:03 UTC"
    )


def test_format_game_when_rejects_a_naive_datetime() -> None:
    with pytest.raises(ValueError, match="timezone-aware"):
        format_game_when(datetime(2026, 12, 7, 9, 3), Language.en)


def test_bot_display_name_translates_only_the_stand_in() -> None:
    assert bot_display_name("Player", Language.uk) == "Гравець"
    assert bot_display_name("@Player_one", Language.uk) == "@Player_one"


def test_start_message_marks_the_brand_and_the_button() -> None:
    assert build_start_message(Language.be) == (
        "Вітаем у <i>The Daily Sudoku</i>.\n"
        "Адна сетка. Адзін спакойны пазл. Націсніце «Гуляць у судоку»"
    )
