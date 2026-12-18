from collections.abc import Sequence
from typing import Any

from aiogram import Bot
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.background import spawn
from app.models.enums import Difficulty, Language
from app.models.user import User
from app.schemas.preferences import (
    GameAssistsPayload,
    UserPreferencesResponse,
    UserPreferencesUpdateRequest,
)
from app.services.chat_menu import apply_chat_menu_language

DEFAULT_ASSISTS = GameAssistsPayload(
    pencil=True,
    highlight_peers=True,
    highlight_same_digit=True,
    mistake_feedback=True,
    dim_completed_digits=True,
    unit_complete_animation=True,
    auto_clear_notes=True,
    sticky_digit=True,
)

DEFAULT_PREFERENCES = UserPreferencesResponse(
    difficulty=Difficulty.medium,
    assists=DEFAULT_ASSISTS,
    custom_assists=DEFAULT_ASSISTS,
    language=Language.en,
)


def _preferences_from_stored(stored: dict[str, Any]) -> UserPreferencesResponse:
    if not stored:
        return DEFAULT_PREFERENCES.model_copy(deep=True)
    return UserPreferencesResponse.model_validate(stored)


def preferences_from_user(user: User) -> UserPreferencesResponse:
    return _preferences_from_stored(user.preferences)


def user_language(user: User) -> Language:
    return preferences_from_user(user).language


async def languages_of_users(
    session: AsyncSession,
    user_ids: Sequence[int],
) -> dict[int, Language]:
    stored_rows = await session.execute(
        select(User.id, User.preferences).where(User.id.in_(user_ids)),
    )
    stored_languages = {
        user_id: _preferences_from_stored(stored).language for user_id, stored in stored_rows
    }
    # A player who never opened the app has no row and gets the defaults, as empty preferences do.
    return {
        user_id: stored_languages.get(user_id, DEFAULT_PREFERENCES.language) for user_id in user_ids
    }


async def update_user_preferences(
    session: AsyncSession,
    user: User,
    body: UserPreferencesUpdateRequest,
    bot: Bot | None,
) -> UserPreferencesResponse:
    # The lock makes an overlapping PUT wait and compare with the language this one saves.
    await session.refresh(user, with_for_update=True)
    saved_language = user_language(user)
    preferences = UserPreferencesResponse(
        difficulty=body.difficulty,
        assists=body.assists,
        custom_assists=body.custom_assists,
        language=body.language,
    )
    user.preferences = preferences.model_dump(mode="json")
    await session.commit()
    if bot is not None and preferences.language != saved_language:
        spawn(
            apply_chat_menu_language(bot, user.id, preferences.language),
            name=f"chat-menu-{user.id}",
        )
    return preferences
