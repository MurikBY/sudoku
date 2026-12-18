from datetime import UTC, datetime
from types import SimpleNamespace

import pytest
from aiogram.types import InlineKeyboardMarkup
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.bot.handlers import handle_invite_code, handle_start
from app.models.enums import Difficulty, GameStatus, Language
from app.models.user import User
from app.schemas.preferences import GameAssistsPayload
from app.services.bot_message_format import format_elapsed
from app.services.code_invite import (
    GameInvite,
    InviteUnavailable,
    LobbyInvite,
    build_game_invite_message,
    build_lobby_invite_message,
    build_unavailable_message,
    normalize_invite_code,
)
from app.services.party.lobby import create_party
from app.services.preferences_service import DEFAULT_PREFERENCES
from app.services.user_upsert import upsert_telegram_user

FULL_ASSISTS = GameAssistsPayload(
    pencil=True,
    highlight_peers=True,
    highlight_same_digit=True,
    mistake_feedback=True,
    dim_completed_digits=False,
    unit_complete_animation=False,
    auto_clear_notes=True,
    sticky_digit=False,
)


def test_normalize_invite_code_accepts_lobby_and_game_lengths() -> None:
    assert normalize_invite_code("ab23cd") == "AB23CD"
    assert normalize_invite_code(" dl99gc45 ") == "DL99GC45"
    assert normalize_invite_code("SHORT") is None
    assert normalize_invite_code("TOO_LONG1") is None
    assert normalize_invite_code("hello!") is None
    assert normalize_invite_code("ab1lcd") is None  # 1 and L excluded from alphabet


def test_build_lobby_invite_message_lists_assists() -> None:
    message = build_lobby_invite_message(
        LobbyInvite(
            code="AB12CD",
            host_display_name="@Host",
            player_count=3,
            difficulty=Difficulty.medium,
            assists=FULL_ASSISTS,
        ),
        Language.en,
    )
    assert "@Host" in message
    assert "Players in lobby: <b>3</b>" in message
    assert "Difficulty: <b>Medium</b>" in message
    assert "<code>AB12CD</code>" in message
    assert "<b>Settings on</b>" in message
    assert "Highlight row / column / box" in message
    assert "<b>Settings off</b>" in message
    assert "Long-press to lock digit" in message


def test_build_game_invite_message_summarizes_stats() -> None:
    message = build_game_invite_message(
        GameInvite(
            code="DL99GC45",
            display_name="@Murik_BY",
            difficulty=Difficulty.easy,
            status=GameStatus.completed,
            started_at=datetime(2026, 8, 14, 0, 49, tzinfo=UTC),
            elapsed_seconds=133,
            mistakes_count=2,
            hints_count=43,
            pencil_count=7,
        ),
        Language.en,
    )
    assert "Game by @Murik_BY" in message
    assert "14 Aug 2026, 00:49 UTC" in message
    assert message.index("14 Aug 2026") < message.index("Status:")
    assert "Completed" in message
    assert format_elapsed(133) == "2:13"
    assert "2:13" in message
    assert "<code>DL99GC45</code>" in message


def test_invite_messages_escape_html_in_names() -> None:
    lobby = build_lobby_invite_message(
        LobbyInvite(
            code="AB12CD",
            host_display_name="<b>@Host</b>",
            player_count=1,
            difficulty=Difficulty.easy,
            assists=FULL_ASSISTS,
        ),
        Language.en,
    )
    assert "<b>&lt;b&gt;@Host&lt;/b&gt;</b>" in lobby

    game = build_game_invite_message(
        GameInvite(
            code="DL99GC45",
            display_name="<b>@Murik_BY</b>",
            difficulty=Difficulty.easy,
            status=GameStatus.completed,
            started_at=datetime(2026, 8, 14, 0, 49, tzinfo=UTC),
            elapsed_seconds=133,
            mistakes_count=0,
            hints_count=0,
            pencil_count=0,
        ),
        Language.en,
    )
    assert "<b>Game by &lt;b&gt;@Murik_BY&lt;/b&gt;</b>" in game


def test_build_unavailable_message_variants() -> None:
    assert "already started" in build_unavailable_message(
        InviteUnavailable(kind="lobby_started", code="AB12CD"),
        Language.en,
    )
    assert "closed" in build_unavailable_message(
        InviteUnavailable(kind="lobby_closed", code="AB12CD"),
        Language.en,
    )
    assert "No lobby or game found" in build_unavailable_message(
        InviteUnavailable(kind="not_found", code="ZZZZZZ"),
        Language.en,
    )


def test_build_unavailable_message_speaks_the_reader_language() -> None:
    assert build_unavailable_message(
        InviteUnavailable(kind="lobby_started", code="AB12CD"),
        Language.be,
    ) == ("Лобі <code>AB12CD</code> ужо пачало гульню і больш не прымае гульцоў.")
    assert build_unavailable_message(
        InviteUnavailable(kind="lobby_closed", code="AB12CD"),
        Language.uk,
    ) == ("Лобі <code>AB12CD</code> закрито.")
    assert build_unavailable_message(
        InviteUnavailable(kind="not_found", code="ZZZZZZ"),
        Language.be,
    ) == ("Па кодзе <code>ZZZZZZ</code> нічога не знойдзена.")


def test_build_lobby_invite_message_in_belarusian() -> None:
    message = build_lobby_invite_message(
        LobbyInvite(
            code="AB12CD",
            host_display_name="Player",
            player_count=2,
            difficulty=Difficulty.hard,
            assists=FULL_ASSISTS,
        ),
        Language.be,
    )
    assert message == (
        "<b>Гулец</b> запрашае вас у лобі судоку.\n"
        "\n"
        "Гульцоў у лобі: <b>2</b>\n"
        "Узровень: <b>Цяжкі</b>\n"
        "Код: <code>AB12CD</code>\n"
        "\n"
        "<b>Уключаныя налады</b>\n"
        "• Пазнакі алоўкам\n"
        "• Падсвечваць лініі і квадрат\n"
        "• Падсвечваць такія ж лічбы\n"
        "• Паказваць памылкі\n"
        "• Аўтаачыстка пазнак\n"
        "\n"
        "<b>Выключаныя налады</b>\n"
        "• Прыглушаць гатовыя лічбы\n"
        "• Успышка пры запаўненні\n"
        "• Утрыманне фіксуе лічбу\n"
        "\n"
        "Лобі – па кнопцы ніжэй."
    )


def test_build_game_invite_message_in_ukrainian() -> None:
    message = build_game_invite_message(
        GameInvite(
            code="DL99GC45",
            display_name="@Murik_BY",
            difficulty=Difficulty.medium,
            status=GameStatus.abandoned,
            started_at=datetime(2026, 8, 4, 0, 49, tzinfo=UTC),
            elapsed_seconds=133,
            mistakes_count=2,
            hints_count=43,
            pencil_count=7,
        ),
        Language.uk,
    )
    assert message == (
        "<b>Гра @Murik_BY</b>\n"
        "\n"
        "4 серп. 2026, 00:49 UTC\n"
        "Статус: <b>Покинута</b>\n"
        "Складність: <b>Середня</b>\n"
        "Час: <b>2:13</b>\n"
        "Помилки: <b>2</b> · Підказки: <b>43</b> · Позначки: <b>7</b>\n"
        "Код: <code>DL99GC45</code>\n"
        "\n"
        "Розбір гри – за кнопкою нижче."
    )


class _FakeBot:
    async def get_me(self) -> SimpleNamespace:
        return SimpleNamespace(username="sudoku_bot")


class _FakeMessage:
    def __init__(self, user_id: int, text: str) -> None:
        self.from_user = SimpleNamespace(id=user_id, username=f"u{user_id}")
        self.text = text
        self.bot = _FakeBot()
        self.answers: list[tuple[str, InlineKeyboardMarkup | None]] = []

    async def answer(self, text: str, **kwargs: object) -> None:
        reply_markup = kwargs.get("reply_markup")
        assert reply_markup is None or isinstance(reply_markup, InlineKeyboardMarkup)
        self.answers.append((text, reply_markup))


def _button_text(reply_markup: InlineKeyboardMarkup | None) -> str:
    assert reply_markup is not None
    return reply_markup.inline_keyboard[0][0].text


async def _player_with_language(session: AsyncSession, user_id: int, language: Language) -> User:
    user = await upsert_telegram_user(session, user_id, f"u{user_id}")
    preferences = DEFAULT_PREFERENCES.model_copy(update={"language": language})
    user.preferences = preferences.model_dump(mode="json")
    await session.commit()
    return user


async def _lobby_code_of_ukrainian_host(session: AsyncSession) -> str:
    host = await _player_with_language(session, 901, Language.uk)
    party = await create_party(session, host, Difficulty.hard, FULL_ASSISTS)
    return party.code


@pytest.mark.asyncio
async def test_lobby_code_reply_speaks_the_sender_language(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        code = await _lobby_code_of_ukrainian_host(session)
        await _player_with_language(session, 902, Language.be)
    message = _FakeMessage(902, code)

    await handle_invite_code(message)

    [(text, reply_markup)] = message.answers
    assert text.startswith("<b>@u901</b> запрашае вас у лобі судоку.")
    assert "Узровень: <b>Цяжкі</b>" in text
    assert "• Пазнакі алоўкам" in text
    assert _button_text(reply_markup) == "Увайсці ў лобі"


@pytest.mark.asyncio
async def test_lobby_code_reply_to_a_player_without_a_row_is_english(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        code = await _lobby_code_of_ukrainian_host(session)
    message = _FakeMessage(903, code)

    await handle_invite_code(message)

    [(text, reply_markup)] = message.answers
    assert text.startswith("<b>@u901</b> invites you to join their Sudoku lobby.")
    assert "Difficulty: <b>Hard</b>" in text
    assert _button_text(reply_markup) == "Join lobby"


@pytest.mark.asyncio
async def test_start_greets_a_new_player_in_english(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    message = _FakeMessage(904, "/start")

    await handle_start(message)

    assert message.answers == [
        (
            "Welcome to <i>The Daily Sudoku</i>.\n"
            "One grid. One quiet puzzle. Tap <b>Play Sudoku</b>",
            None,
        ),
    ]


@pytest.mark.asyncio
async def test_start_greets_a_player_in_the_chosen_language(
    isolated_session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with isolated_session_factory() as session:
        await _player_with_language(session, 905, Language.uk)
    message = _FakeMessage(905, "/start")

    await handle_start(message)

    assert message.answers == [
        (
            "Вітаємо в <i>The Daily Sudoku</i>.\n"
            "Одна сітка. Один спокійний пазл. Натисніть «Грати в судоку»",
            None,
        ),
    ]
