from __future__ import annotations

from datetime import UTC, datetime

from app.models.enums import Language
from app.services.bot_texts import BRAND, bot_texts
from app.services.user_display_name import ANONYMOUS_DISPLAY_NAME


def format_elapsed(total_seconds: int) -> str:
    minutes = total_seconds // 60
    seconds = total_seconds % 60
    return f"{minutes}:{seconds:02d}"


def format_game_when(started_at: datetime, language: Language) -> str:
    if started_at.tzinfo is None:
        raise ValueError("started_at must be timezone-aware")
    moment = started_at.astimezone(UTC)
    month = bot_texts(language).short_months[moment.month - 1]
    return f"{moment.day} {month} {moment.year}, {moment:%H:%M} UTC"


# The server's stand-in for a player without a username, shown as the reader's word for "Player".
def bot_display_name(name: str, language: Language) -> str:
    if name == ANONYMOUS_DISPLAY_NAME:
        return bot_texts(language).player
    return name


def build_start_message(language: Language) -> str:
    texts = bot_texts(language)
    return texts.start.format(brand=f"<i>{BRAND}</i>", button=texts.start_button)
