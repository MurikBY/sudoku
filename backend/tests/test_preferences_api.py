import pytest
from httpx import AsyncClient
from pydantic import ValidationError

from app.models.user import User
from app.services.preferences_service import DEFAULT_PREFERENCES, preferences_from_user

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
