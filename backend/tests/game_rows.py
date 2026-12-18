import uuid
from datetime import UTC, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.enums import Difficulty, GameStatus
from app.models.game import Game
from app.services.preferences_service import DEFAULT_ASSISTS
from app.services.user_upsert import upsert_telegram_user
from tests.fixtures import KNOWN_PUZZLE, KNOWN_SOLUTION


async def insert_game(
    session: AsyncSession,
    user_id: int,
    *,
    difficulty: Difficulty = Difficulty.easy,
    status: GameStatus = GameStatus.completed,
    elapsed_seconds: int,
    mistakes_count: int = 0,
    hints_count: int = 0,
    is_analysis: bool = False,
    is_lesson: bool = False,
    party_id: uuid.UUID | None = None,
) -> Game:
    await upsert_telegram_user(session, user_id, f"u{user_id}")
    completed = status == GameStatus.completed
    game = Game(
        user_id=user_id,
        party_id=party_id,
        difficulty=difficulty,
        status=status,
        puzzle=KNOWN_PUZZLE,
        solution=KNOWN_SOLUTION,
        current_grid=KNOWN_SOLUTION if completed else KNOWN_PUZZLE,
        elapsed_seconds=elapsed_seconds,
        mistakes_count=mistakes_count,
        hints_count=hints_count,
        is_analysis=is_analysis,
        is_lesson=is_lesson,
        assists=DEFAULT_ASSISTS.model_dump(mode="json"),
        share_code=uuid.uuid4().hex[:8].upper(),
        completed_at=datetime.now(UTC) if completed else None,
    )
    session.add(game)
    await session.commit()
    await session.refresh(game)
    return game
