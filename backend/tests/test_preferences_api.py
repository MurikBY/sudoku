import logging
from typing import Any, cast

import pytest
from aiogram import Bot
from aiogram.types import MenuButtonWebApp
from httpx import AsyncClient
from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.background import drain
from app.bot.setup import configure_chat_menu_button
from app.main import app
from app.models.enums import Language
from app.models.user import User
from app.schemas.preferences import UserPreferencesUpdateRequest
from app.services.preferences_service import (
    DEFAULT_PREFERENCES,
    preferences_from_user,
    update_user_preferences,
)
from tests.log_capture import capture_logger
from tests.player_language import preferences_in_language

DEFAULT_ASSISTS = {
    "pencil": True,
    "highlight_peers": True,
    "highlight_same_digit": True,
    "mistake_feedback": True,
    "dim_completed_digits": True,
    "unit_complete_animation": True,
    "auto_clear_notes": True,
    "sticky_digit": True,
}

FULL_ASSISTS = {
    "pencil": True,
    "highlight_peers": True,
    "highlight_same_digit": True,
    "mistake_feedback": True,
    "dim_completed_digits": True,
    "unit_complete_animation": True,
    "auto_clear_notes": True,
    "sticky_digit": True,
}


@pytest.mark.asyncio
async def test_get_preferences_returns_defaults(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
):
    response = await async_client.get("/api/users/me/preferences", headers=auth_headers)
    assert response.status_code == 200
    body = response.json()
    assert body["difficulty"] == "medium"
    assert body["assists"] == DEFAULT_ASSISTS
    assert body["custom_assists"] == DEFAULT_ASSISTS
    assert body["language"] == "en"


@pytest.mark.asyncio
async def test_put_preferences_persists(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
):
    payload = {
        "difficulty": "hard",
        "assists": FULL_ASSISTS,
        "custom_assists": DEFAULT_ASSISTS,
        "language": "be",
    }
    put_response = await async_client.put(
        "/api/users/me/preferences",
        json=payload,
        headers=auth_headers,
    )
    assert put_response.status_code == 200
    assert put_response.json() == payload

    get_response = await async_client.get("/api/users/me/preferences", headers=auth_headers)
    assert get_response.status_code == 200
    assert get_response.json() == payload


@pytest.mark.asyncio
async def test_put_preferences_rejects_invalid_payload(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
):
    response = await async_client.put(
        "/api/users/me/preferences",
        json={
            "difficulty": "hard",
            "assists": {"pencil": True},
            "custom_assists": DEFAULT_ASSISTS,
            "language": "en",
        },
        headers=auth_headers,
    )
    assert response.status_code == 422


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "language_field",
    [{"language": "by"}, {"language": "ua"}, {"language": "ru"}, {"language": None}, {}],
    ids=["by", "ua", "ru", "null", "missing"],
)
async def test_put_preferences_rejects_a_language_outside_en_be_uk(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
    language_field: dict[str, str | None],
):
    response = await async_client.put(
        "/api/users/me/preferences",
        json={
            "difficulty": "hard",
            "assists": DEFAULT_ASSISTS,
            "custom_assists": DEFAULT_ASSISTS,
            **language_field,
        },
        headers=auth_headers,
    )
    assert response.status_code == 422


def test_stored_preferences_without_language_are_a_read_error():
    stored = DEFAULT_PREFERENCES.model_dump(mode="json")
    del stored["language"]

    with pytest.raises(ValidationError, match="language"):
        preferences_from_user(User(id=1, preferences=stored))


@pytest.mark.asyncio
async def test_preferences_require_auth(async_client: AsyncClient):
    response = await async_client.get("/api/users/me/preferences")
    assert response.status_code == 401
    assert response.json()["code"] == "unauthorized"
    assert response.json()["message"] == "X-Init-Data header is missing"


class _MenuBot:
    def __init__(self, error: Exception | None = None) -> None:
        self.error = error
        self.menu_buttons: list[tuple[int | None, str, str]] = []

    async def set_chat_menu_button(
        self,
        chat_id: int | None = None,
        menu_button: MenuButtonWebApp | None = None,
    ) -> bool:
        if self.error is not None:
            raise self.error
        assert menu_button is not None
        self.menu_buttons.append((chat_id, menu_button.text, menu_button.web_app.url))
        return True


async def _put_preferences_with_bot(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
    bot: object | None,
    preferences: dict[str, Any],
) -> int:
    app.state.bot = bot
    try:
        response = await async_client.put(
            "/api/users/me/preferences",
            json=preferences,
            headers=auth_headers,
        )
        await drain()
    finally:
        app.state.bot = None
    return response.status_code


@pytest.mark.asyncio
async def test_language_change_sets_the_chat_menu_button(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
):
    bot = _MenuBot()

    belarusian = preferences_in_language(Language.be)
    belarusian_hard = {**belarusian, "difficulty": "hard"}
    english = preferences_in_language(Language.en)

    assert await _put_preferences_with_bot(async_client, auth_headers, bot, belarusian) == 200
    assert await _put_preferences_with_bot(async_client, auth_headers, bot, belarusian_hard) == 200
    assert await _put_preferences_with_bot(async_client, auth_headers, bot, english) == 200

    assert bot.menu_buttons == [
        (42, "Гуляць у судоку", "https://sudoku.murik.dev"),
        (42, "Play Sudoku", "https://sudoku.murik.dev"),
    ]


@pytest.mark.asyncio
async def test_saving_the_default_language_leaves_the_menu_button(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
):
    bot = _MenuBot()

    english = preferences_in_language(Language.en)
    assert await _put_preferences_with_bot(async_client, auth_headers, bot, english) == 200

    assert bot.menu_buttons == []


@pytest.mark.asyncio
async def test_menu_button_failure_is_logged_and_the_language_is_saved(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
    caplog: pytest.LogCaptureFixture,
    monkeypatch: pytest.MonkeyPatch,
):
    capture_logger(caplog, monkeypatch, "app.services.chat_menu", logging.INFO)
    bot = _MenuBot(error=RuntimeError("chat not found"))

    ukrainian = preferences_in_language(Language.uk)
    assert await _put_preferences_with_bot(async_client, auth_headers, bot, ukrainian) == 200

    response = await async_client.get("/api/users/me/preferences", headers=auth_headers)
    assert response.json()["language"] == "uk"
    assert [record.getMessage() for record in caplog.records] == [
        "chat menu: set failed user_id=42 language=uk",
    ]


@pytest.mark.asyncio
async def test_language_change_without_a_bot_saves_and_calls_nothing(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
    caplog: pytest.LogCaptureFixture,
    monkeypatch: pytest.MonkeyPatch,
):
    capture_logger(caplog, monkeypatch, "app.services.chat_menu", logging.INFO)
    belarusian = preferences_in_language(Language.be)
    assert await _put_preferences_with_bot(async_client, auth_headers, None, belarusian) == 200

    response = await async_client.get("/api/users/me/preferences", headers=auth_headers)
    assert response.json()["language"] == "be"
    assert caplog.records == []


@pytest.mark.asyncio
async def test_default_menu_button_is_english():
    bot = _MenuBot()

    await configure_chat_menu_button(cast(Bot, bot))

    assert bot.menu_buttons == [(None, "Play Sudoku", "https://sudoku.murik.dev")]


async def _load_user(session: AsyncSession, user_id: int) -> User:
    user = await session.get(User, user_id)
    assert user is not None
    return user


@pytest.mark.asyncio
async def test_language_change_compares_with_the_language_another_request_saved(
    isolated_session_factory: async_sessionmaker[AsyncSession],
):
    bot = _MenuBot()
    async with isolated_session_factory() as session:
        session.add(User(id=42, preferences={}))
        await session.commit()

    async with isolated_session_factory() as first, isolated_session_factory() as second:
        first_user = await _load_user(first, 42)
        second_user = await _load_user(second, 42)
        belarusian = UserPreferencesUpdateRequest.model_validate(
            preferences_in_language(Language.be)
        )
        english = UserPreferencesUpdateRequest.model_validate(preferences_in_language(Language.en))
        await update_user_preferences(first, first_user, belarusian, cast(Bot, bot))
        await update_user_preferences(second, second_user, english, cast(Bot, bot))
        await drain()

    assert bot.menu_buttons == [
        (42, "Гуляць у судоку", "https://sudoku.murik.dev"),
        (42, "Play Sudoku", "https://sudoku.murik.dev"),
    ]
