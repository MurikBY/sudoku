import uuid

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.models.enums import Difficulty, GameStatus, PartyStatus
from app.models.party import Party
from app.services.stats.clean_best import PreviousCleanTimes, previous_clean_times
from tests.fixtures import PARTY_ASSISTS
from tests.game_rows import insert_game

PLAYER_ID = 42
OTHER_PLAYER_ID = 99


async def _insert_party(session: AsyncSession, host_user_id: int) -> uuid.UUID:
    party = Party(
        code="PRT001",
        host_user_id=host_user_id,
        difficulty=Difficulty.easy,
        assists=dict(PARTY_ASSISTS),
        status=PartyStatus.started,
    )
    session.add(party)
    await session.commit()
    return party.id


def test_previous_clean_times_rejects_an_average_without_a_best() -> None:
    with pytest.raises(ValueError, match="both be set or both be None"):
        PreviousCleanTimes(avg_seconds=300, best_seconds=None)
    with pytest.raises(ValueError, match="both be set or both be None"):
        PreviousCleanTimes(avg_seconds=None, best_seconds=300)


@pytest.mark.asyncio
async def test_first_clean_win_has_no_previous_times(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        first = await insert_game(session, PLAYER_ID, elapsed_seconds=300)
        assert await previous_clean_times(session, first) == PreviousCleanTimes(
            avg_seconds=None,
            best_seconds=None,
        )


@pytest.mark.asyncio
async def test_previous_average_drops_the_fraction(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await insert_game(session, PLAYER_ID, elapsed_seconds=300)
        await insert_game(session, PLAYER_ID, elapsed_seconds=301)
        current = await insert_game(session, PLAYER_ID, elapsed_seconds=500)
        assert await previous_clean_times(session, current) == PreviousCleanTimes(
            avg_seconds=300,
            best_seconds=300,
        )


@pytest.mark.asyncio
async def test_previous_best_equal_to_this_game_stays_the_previous_best(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await insert_game(session, PLAYER_ID, elapsed_seconds=300)
        await insert_game(session, PLAYER_ID, elapsed_seconds=400)
        current = await insert_game(session, PLAYER_ID, elapsed_seconds=300)
        assert await previous_clean_times(session, current) == PreviousCleanTimes(
            avg_seconds=350,
            best_seconds=300,
        )


@pytest.mark.asyncio
async def test_previous_times_skip_games_with_mistakes_or_hints(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await insert_game(session, PLAYER_ID, elapsed_seconds=100, mistakes_count=1)
        await insert_game(session, PLAYER_ID, elapsed_seconds=100, hints_count=1)
        await insert_game(session, PLAYER_ID, elapsed_seconds=300)
        current = await insert_game(session, PLAYER_ID, elapsed_seconds=500)
        assert await previous_clean_times(session, current) == PreviousCleanTimes(
            avg_seconds=300,
            best_seconds=300,
        )

        await insert_game(session, PLAYER_ID, elapsed_seconds=100)
        assert await previous_clean_times(session, current) == PreviousCleanTimes(
            avg_seconds=200,
            best_seconds=100,
        )


@pytest.mark.asyncio
async def test_previous_times_skip_other_levels_players_and_unscored_or_unfinished_games(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await insert_game(session, PLAYER_ID, elapsed_seconds=300)
        await insert_game(session, PLAYER_ID, difficulty=Difficulty.medium, elapsed_seconds=100)
        await insert_game(session, OTHER_PLAYER_ID, elapsed_seconds=100)
        await insert_game(session, PLAYER_ID, elapsed_seconds=100, is_lesson=True)
        await insert_game(session, PLAYER_ID, elapsed_seconds=100, is_analysis=True)
        await insert_game(session, PLAYER_ID, status=GameStatus.abandoned, elapsed_seconds=100)
        await insert_game(session, PLAYER_ID, status=GameStatus.in_progress, elapsed_seconds=100)
        current = await insert_game(session, PLAYER_ID, elapsed_seconds=500)
        assert await previous_clean_times(session, current) == PreviousCleanTimes(
            avg_seconds=300,
            best_seconds=300,
        )


@pytest.mark.asyncio
async def test_previous_times_count_a_clean_party_win(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await insert_game(session, PLAYER_ID, elapsed_seconds=300)
        party_id = await _insert_party(session, PLAYER_ID)
        await insert_game(session, PLAYER_ID, elapsed_seconds=100, party_id=party_id)
        current = await insert_game(session, PLAYER_ID, elapsed_seconds=500)
        assert await previous_clean_times(session, current) == PreviousCleanTimes(
            avg_seconds=200,
            best_seconds=100,
        )


@pytest.mark.asyncio
async def test_game_with_mistakes_compares_to_the_previous_clean_wins(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await insert_game(session, PLAYER_ID, elapsed_seconds=300)
        await insert_game(session, PLAYER_ID, elapsed_seconds=200)
        current = await insert_game(session, PLAYER_ID, elapsed_seconds=500, mistakes_count=2)
        assert await previous_clean_times(session, current) == PreviousCleanTimes(
            avg_seconds=250,
            best_seconds=200,
        )
