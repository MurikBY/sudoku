import logging
from dataclasses import dataclass

from aiogram import Bot
from sqlalchemy.ext.asyncio import AsyncSession

from app.background import spawn
from app.models.enums import Difficulty, Language
from app.models.game import Game
from app.schemas.game import CompletionRecap
from app.services import top10_drop_cooldown as top10_drop_cooldowns
from app.services.party_notify import (
    PartyCompletionNotice,
    build_party_completion_notice,
    send_party_completion_notice,
)
from app.services.preferences_service import languages_of_users
from app.services.rating_notify import send_top10_drop_message
from app.services.stats.clean_best import (
    CompletionRanks,
    build_completion_recap,
    completion_ranks,
    ejected_top10_user_id,
    is_scored_completion,
    previous_clean_times,
)

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class Top10DropNotice:
    user_id: int
    language: Language


@dataclass(frozen=True)
class CompletionNotices:
    difficulty: Difficulty
    party: PartyCompletionNotice | None
    top10_drop: Top10DropNotice | None


async def announce_completion(
    bot: Bot | None,
    session: AsyncSession,
    game: Game,
) -> CompletionRecap | None:
    # Lessons and analyses are not scored: no recap, no rating, no notices.
    if not is_scored_completion(game):
        return None
    # One lookup of the previous clean times serves the ranks, the recap and the Top 10 drop.
    previous = await previous_clean_times(session, game)
    ranks = await completion_ranks(session, game, previous)
    await _schedule_completion_notices(bot, session, game, ranks)
    return await build_completion_recap(session, game, ranks, previous)


async def _schedule_completion_notices(
    bot: Bot | None,
    session: AsyncSession,
    game: Game,
    ranks: CompletionRanks,
) -> None:
    # Recipients are read inside the request; the Bot API calls run after the response.
    if bot is None:
        return
    notices = CompletionNotices(
        difficulty=game.difficulty,
        party=await _party_notice(session, game),
        top10_drop=await _top10_drop_notice(session, game, ranks),
    )
    spawn(_send_completion_notices(bot, notices), name=f"completion-notices-{game.id}")


async def _party_notice(session: AsyncSession, game: Game) -> PartyCompletionNotice | None:
    if game.party_id is None:
        return None
    try:
        return await build_party_completion_notice(session, game)
    except Exception:
        logger.exception("party completion notify failed game_id=%s", game.id)
        return None


async def _top10_drop_notice(
    session: AsyncSession,
    game: Game,
    ranks: CompletionRanks,
) -> Top10DropNotice | None:
    try:
        notice = await _ejected_player_notice(session, game, ranks)
    except Exception:
        logger.exception("top10 drop notify failed game_id=%s", game.id)
        return None
    if notice is None:
        return None
    if not top10_drop_cooldowns.top10_drop_cooldown.claim(notice.user_id, game.difficulty):
        logger.info("top10 drop notify skipped by cooldown user_id=%s", notice.user_id)
        return None
    return notice


async def _ejected_player_notice(
    session: AsyncSession,
    game: Game,
    ranks: CompletionRanks,
) -> Top10DropNotice | None:
    dropped_user_id = await ejected_top10_user_id(session, game, ranks)
    if dropped_user_id is None:
        return None
    languages = await languages_of_users(session, [dropped_user_id])
    return Top10DropNotice(user_id=dropped_user_id, language=languages[dropped_user_id])


async def _send_completion_notices(bot: Bot, notices: CompletionNotices) -> None:
    if notices.party is not None:
        await send_party_completion_notice(bot, notices.party)
    if notices.top10_drop is not None:
        await send_top10_drop_message(
            bot,
            notices.top10_drop.user_id,
            notices.difficulty,
            notices.top10_drop.language,
        )
