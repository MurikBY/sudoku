import importlib.util
from pathlib import Path
from types import ModuleType
from typing import Any

import pytest
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.models.user import User

_DIFFICULTY_ONLY = {"difficulty": "hard"}
_BELARUSIAN = {"difficulty": "easy", "language": "be"}


def _load_migration() -> ModuleType:
    path = (
        Path(__file__).resolve().parents[1] / "alembic" / "versions" / "025_preferences_language.py"
    )
    spec = importlib.util.spec_from_file_location("migration_025", path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"cannot load migration: {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_MIGRATION = _load_migration()


async def _insert_users(session: AsyncSession) -> None:
    session.add_all(
        [
            User(id=1, username="empty", preferences={}),
            User(id=2, username="no_language", preferences=_DIFFICULTY_ONLY),
            User(id=3, username="belarusian", preferences=_BELARUSIAN),
        ],
    )
    await session.commit()


async def _run(
    factory: async_sessionmaker[AsyncSession],
    statement: str,
) -> dict[int, dict[str, Any]]:
    async with factory() as session:
        await session.execute(text(statement))
        await session.commit()
    async with factory() as session:
        preferences_rows = await session.execute(
            select(User.id, User.preferences).order_by(User.id),
        )
        return dict(preferences_rows.tuples().all())


@pytest.mark.asyncio
async def test_upgrade_adds_english_only_where_language_is_missing(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await _insert_users(session)

    preferences_by_user = await _run(isolated_session_factory, _MIGRATION.UPGRADE_SQL)

    assert preferences_by_user == {
        1: {},
        2: {"difficulty": "hard", "language": "en"},
        3: _BELARUSIAN,
    }


@pytest.mark.asyncio
async def test_downgrade_removes_the_language_key(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await _insert_users(session)
    await _run(isolated_session_factory, _MIGRATION.UPGRADE_SQL)

    preferences_by_user = await _run(isolated_session_factory, _MIGRATION.DOWNGRADE_SQL)

    assert preferences_by_user == {
        1: {},
        2: _DIFFICULTY_ONLY,
        3: {"difficulty": "easy"},
    }
