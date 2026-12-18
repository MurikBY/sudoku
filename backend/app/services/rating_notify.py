from __future__ import annotations

import logging

from aiogram import Bot

from app.models.enums import Difficulty, Language
from app.services.bot_texts import bot_texts

logger = logging.getLogger(__name__)


def build_top10_drop_message(difficulty: Difficulty, language: Language) -> str:
    texts = bot_texts(language)
    return texts.top10.format(level=texts.difficulty[difficulty])


async def send_top10_drop_message(
    bot: Bot,
    user_id: int,
    difficulty: Difficulty,
    language: Language,
) -> None:
    try:
        await bot.send_message(
            chat_id=user_id,
            text=build_top10_drop_message(difficulty, language),
        )
    except Exception:
        logger.exception("top10 drop notify: send failed user_id=%s", user_id)
    else:
        logger.info("top10 drop notify: sent user_id=%s difficulty=%s", user_id, difficulty.value)
