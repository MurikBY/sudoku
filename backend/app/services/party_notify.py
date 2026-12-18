from __future__ import annotations

import html
import logging
import uuid
from dataclasses import dataclass
from datetime import datetime

from aiogram import Bot
from aiogram.enums import ParseMode
from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.enums import Language
from app.models.game import Game
from app.models.party import Party
from app.services.bot_message_format import bot_display_name, format_elapsed, format_game_when
from app.services.bot_texts import bot_texts
from app.services.preferences_service import languages_of_users

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class PartyCompletionNotice:
    party_id: uuid.UUID
    completer_display_name: str
    elapsed_seconds: int
    code: str
    started_at: datetime
    recipient_languages: dict[int, Language]


def build_completion_message(
    display_name: str,
    elapsed_seconds: int,
    code: str,
    started_at: datetime,
    language: Language,
) -> str:
    texts = bot_texts(language)
    name = html.escape(bot_display_name(display_name, language))
    finished = texts.party_done.format(
        name=f"<b>{name}</b>",
        t=f"<b>{format_elapsed(elapsed_seconds)}</b>",
    )
    lobby = texts.party_lobby.format(
        code=f"<code>{code}</code>",
        when=format_game_when(started_at, language),
    )
    return f"{finished}\n\n{lobby}"


async def build_party_completion_notice(
    session: AsyncSession,
    game: Game,
) -> PartyCompletionNotice:
    party_id = game.party_id
    if party_id is None:
        raise ValueError("party completion notify requires a party game")
    result = await session.execute(
        select(Party).where(Party.id == party_id).options(selectinload(Party.members)),
    )
    party = result.scalar_one_or_none()
    if party is None:
        raise RuntimeError(f"party not found: {party_id}")
    started_at = party.started_at
    if started_at is None:
        raise RuntimeError(f"party has no started_at: {party_id}")

    completer = next(
        (member for member in party.members if member.user_id == game.user_id),
        None,
    )
    if completer is None:
        raise RuntimeError(f"completer is not a party member: {game.user_id}")

    recipient_ids = [member.user_id for member in party.members if member.user_id != game.user_id]
    return PartyCompletionNotice(
        party_id=party.id,
        completer_display_name=completer.display_name,
        elapsed_seconds=game.elapsed_seconds,
        code=party.code,
        started_at=started_at,
        recipient_languages=await languages_of_users(session, recipient_ids),
    )


def _notice_message(notice: PartyCompletionNotice, language: Language) -> str:
    return build_completion_message(
        notice.completer_display_name,
        notice.elapsed_seconds,
        notice.code,
        notice.started_at,
        language,
    )


async def send_party_completion_notice(bot: Bot, notice: PartyCompletionNotice) -> None:
    bot_username = await _bot_username(bot)
    for recipient_id, language in notice.recipient_languages.items():
        try:
            await bot.send_message(
                chat_id=recipient_id,
                text=_notice_message(notice, language),
                parse_mode=ParseMode.HTML,
                reply_markup=_party_results_button(bot_username, notice.party_id, language),
            )
        except Exception:
            logger.exception(
                "party notify: send failed user_id=%s party_id=%s",
                recipient_id,
                notice.party_id,
            )
        else:
            logger.info(
                "party notify: sent user_id=%s party_id=%s",
                recipient_id,
                notice.party_id,
            )


async def _bot_username(bot: Bot) -> str | None:
    try:
        me = await bot.me()
    except Exception:
        logger.exception("party notify: failed to build deep link")
        return None
    return me.username


def _party_results_button(
    bot_username: str | None,
    party_id: uuid.UUID,
    language: Language,
) -> InlineKeyboardMarkup | None:
    if not bot_username:
        return None
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text=bot_texts(language).party_button,
                    url=f"https://t.me/{bot_username}?startapp=party_{party_id}",
                ),
            ],
        ],
    )
