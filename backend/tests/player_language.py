from typing import Any

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.enums import Language
from app.models.user import User
from app.services.preferences_service import DEFAULT_PREFERENCES


def preferences_in_language(language: Language) -> dict[str, Any]:
    preferences = DEFAULT_PREFERENCES.model_copy(update={"language": language})
    return preferences.model_dump(mode="json")


async def save_language(
    async_client: AsyncClient,
    headers: dict[str, str],
    language: Language,
) -> None:
    saved = await async_client.put(
        "/api/users/me/preferences",
        json=preferences_in_language(language),
        headers=headers,
    )
    assert saved.status_code == 200, saved.text


async def store_language(session: AsyncSession, user_id: int, language: Language) -> None:
    user = await session.get(User, user_id)
    if user is None:
        raise RuntimeError(f"user not found: {user_id}")
    user.preferences = preferences_in_language(language)
    await session.commit()
