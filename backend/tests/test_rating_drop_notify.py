import logging
from typing import cast

import pytest
from aiogram import Bot
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.background import drain
from app.models.enums import Difficulty, Language
from app.models.game import Game
from app.models.user import User
from app.services.game_completion_notify import announce_completion
from app.services.rating_notify import build_top10_drop_message, send_top10_drop_message
from app.services.stats.clean_best import (
    completion_ranks,
    ejected_top10_user_id,
    previous_clean_times,
)
from app.services.top10_drop_cooldown import TOP10_DROP_COOLDOWN_SECONDS, Top10DropCooldown
from app.services.user_reset_service import reset_user_play_data
from app.services.user_upsert import upsert_telegram_user
from tests.game_rows import insert_game
from tests.log_capture import capture_logger
from tests.player_language import store_language

TENTH_USER_ID = 1010
ELEVENTH_USER_ID = 1011


def test_build_top10_drop_message_uses_difficulty_name() -> None:
    assert (
        build_top10_drop_message(Difficulty.easy, Language.en)
        == "You were pushed out of the Easy Top 10. Play a clean game to climb back."
    )
    assert "Medium Top 10" in build_top10_drop_message(Difficulty.medium, Language.en)
    assert "Hard Top 10" in build_top10_drop_message(Difficulty.hard, Language.en)


def test_build_top10_drop_message_names_the_level_in_the_player_language() -> None:
    assert (
        build_top10_drop_message(Difficulty.hard, Language.be)
        == "Вас выцеснілі з топ-10 «Цяжкі». Згуляйце чыста, каб вярнуцца."
    )
    assert (
        build_top10_drop_message(Difficulty.easy, Language.uk)
        == "Вас витіснили з топ-10 «Легка». Зіграйте чисто, щоб повернутися."
    )


async def _ejected(session: AsyncSession, game: Game) -> int | None:
    previous = await previous_clean_times(session, game)
    ranks = await completion_ranks(session, game, previous)
    return await ejected_top10_user_id(session, game, ranks)


async def _seed_top10(session: AsyncSession, difficulty: Difficulty) -> None:
    for index in range(10):
        await insert_game(
            session,
            1001 + index,
            difficulty=difficulty,
            elapsed_seconds=100 + index * 10,
        )


@pytest.mark.asyncio
async def test_ejected_top10_when_new_player_enters(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await _seed_top10(session, Difficulty.easy)
        entering = await insert_game(
            session,
            ELEVENTH_USER_ID,
            elapsed_seconds=50,
        )
        assert await _ejected(session, entering) == TENTH_USER_ID


@pytest.mark.asyncio
async def test_ejected_top10_none_when_board_had_fewer_than_ten(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        for index in range(9):
            await insert_game(
                session,
                1001 + index,
                elapsed_seconds=100 + index * 10,
            )
        tenth = await insert_game(session, TENTH_USER_ID, elapsed_seconds=50)
        assert await _ejected(session, tenth) is None


@pytest.mark.asyncio
async def test_ejected_top10_none_when_existing_top10_improves(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await _seed_top10(session, Difficulty.easy)
        improved = await insert_game(session, 1001, elapsed_seconds=40)
        assert await _ejected(session, improved) is None


@pytest.mark.asyncio
async def test_ejected_top10_when_eleventh_moves_into_tenth(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await _seed_top10(session, Difficulty.easy)
        await insert_game(
            session,
            ELEVENTH_USER_ID,
            elapsed_seconds=250,
        )
        entering = await insert_game(
            session,
            ELEVENTH_USER_ID,
            elapsed_seconds=105,
        )
        assert await _ejected(session, entering) == TENTH_USER_ID


@pytest.mark.asyncio
async def test_ejected_top10_none_for_dirty_or_analysis(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await _seed_top10(session, Difficulty.easy)
        dirty = await insert_game(
            session,
            ELEVENTH_USER_ID,
            elapsed_seconds=50,
            mistakes_count=1,
        )
        analysis = await insert_game(
            session,
            ELEVENTH_USER_ID + 1,
            elapsed_seconds=40,
            is_analysis=True,
        )
        lesson = await insert_game(
            session,
            ELEVENTH_USER_ID + 2,
            elapsed_seconds=30,
            is_lesson=True,
        )
        assert await _ejected(session, dirty) is None
        assert await _ejected(session, analysis) is None
        assert await _ejected(session, lesson) is None


@pytest.mark.asyncio
async def test_ejected_top10_ignores_other_difficulty(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await _seed_top10(session, Difficulty.easy)
        medium = await insert_game(
            session,
            ELEVENTH_USER_ID,
            difficulty=Difficulty.medium,
            elapsed_seconds=50,
        )
        assert await _ejected(session, medium) is None


class _RecordingBot:
    def __init__(self) -> None:
        self.messages: list[tuple[int, str]] = []

    async def send_message(self, chat_id: int, text: str, **_kwargs: object) -> None:
        self.messages.append((chat_id, text))


@pytest.mark.asyncio
async def test_reset_and_rewin_does_not_message_the_same_player_again(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    bot = _RecordingBot()
    async with isolated_session_factory() as session:
        await _seed_top10(session, Difficulty.easy)
        for _attempt in range(3):
            win = await insert_game(session, ELEVENTH_USER_ID, elapsed_seconds=50)
            await announce_completion(cast(Bot, bot), session, win)
            await drain()
            attacker = await session.get(User, ELEVENTH_USER_ID)
            assert attacker is not None
            await reset_user_play_data(session, attacker)

    assert bot.messages == [
        (TENTH_USER_ID, build_top10_drop_message(Difficulty.easy, Language.en)),
    ]


@pytest.mark.asyncio
async def test_top10_drop_message_speaks_the_dropped_player_language(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    bot = _RecordingBot()
    async with isolated_session_factory() as session:
        await _seed_top10(session, Difficulty.hard)
        await store_language(session, TENTH_USER_ID, Language.be)
        await upsert_telegram_user(session, ELEVENTH_USER_ID, "attacker")
        await store_language(session, ELEVENTH_USER_ID, Language.uk)
        win = await insert_game(
            session,
            ELEVENTH_USER_ID,
            difficulty=Difficulty.hard,
            elapsed_seconds=50,
        )
        await announce_completion(cast(Bot, bot), session, win)
        await drain()

    assert bot.messages == [
        (
            TENTH_USER_ID,
            "Вас выцеснілі з топ-10 «Цяжкі». Згуляйце чыста, каб вярнуцца.",
        ),
    ]


@pytest.mark.asyncio
async def test_top10_drop_message_logs_the_delivery(
    caplog: pytest.LogCaptureFixture,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    bot = _RecordingBot()
    capture_logger(caplog, monkeypatch, "app.services.rating_notify", logging.INFO)

    await send_top10_drop_message(cast(Bot, bot), TENTH_USER_ID, Difficulty.easy, Language.en)

    assert bot.messages == [
        (TENTH_USER_ID, build_top10_drop_message(Difficulty.easy, Language.en)),
    ]
    assert [r.message for r in caplog.records if r.name == "app.services.rating_notify"] == [
        f"top10 drop notify: sent user_id={TENTH_USER_ID} difficulty=easy",
    ]


def test_cooldown_allows_one_message_per_player_and_difficulty_per_window() -> None:
    now = {"seconds": 1_000.0}
    cooldown = Top10DropCooldown(clock=lambda: now["seconds"])

    assert cooldown.claim(TENTH_USER_ID, Difficulty.easy)
    assert not cooldown.claim(TENTH_USER_ID, Difficulty.easy)
    assert cooldown.claim(TENTH_USER_ID, Difficulty.hard)
    assert cooldown.claim(ELEVENTH_USER_ID, Difficulty.easy)

    now["seconds"] += TOP10_DROP_COOLDOWN_SECONDS
    assert cooldown.claim(TENTH_USER_ID, Difficulty.easy)
