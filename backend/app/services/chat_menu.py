from __future__ import annotations

import logging

from aiogram import Bot
from aiogram.types import MenuButtonWebApp, WebAppInfo

from app.config import settings
from app.models.enums import Language
from app.services.bot_texts import bot_texts

logger = logging.getLogger(__name__)


def menu_button(language: Language) -> MenuButtonWebApp:
    return MenuButtonWebApp(
        text=bot_texts(language).menu,
        web_app=WebAppInfo(url=settings.WEBAPP_URL),
    )


# One attempt: a failure is logged, and the next language change sets the button again.
async def apply_chat_menu_language(bot: Bot, user_id: int, language: Language) -> None:
    try:
        await bot.set_chat_menu_button(chat_id=user_id, menu_button=menu_button(language))
    except Exception:
        logger.exception("chat menu: set failed user_id=%s language=%s", user_id, language.value)
