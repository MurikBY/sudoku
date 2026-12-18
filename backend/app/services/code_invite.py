from __future__ import annotations

import html
from dataclasses import dataclass
from datetime import datetime
from typing import Literal, assert_never

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.enums import Difficulty, GameStatus, Language, PartyStatus
from app.models.game import Game
from app.models.party import Party
from app.schemas.preferences import GameAssistsPayload
from app.services.bot_message_format import bot_display_name, format_elapsed, format_game_when
from app.services.bot_texts import BotTexts, bot_texts
from app.services.unique_codes import CODE_ALPHABET, PARTY_CODE_LENGTH, SHARE_CODE_LENGTH
from app.services.user_display_name import ANONYMOUS_DISPLAY_NAME


@dataclass(frozen=True, slots=True)
class LobbyInvite:
    code: str
    host_display_name: str
    player_count: int
    difficulty: Difficulty
    assists: GameAssistsPayload


@dataclass(frozen=True, slots=True)
class GameInvite:
    code: str
    display_name: str
    difficulty: Difficulty
    status: GameStatus
    started_at: datetime
    elapsed_seconds: int
    mistakes_count: int
    hints_count: int
    pencil_count: int


@dataclass(frozen=True, slots=True)
class InviteUnavailable:
    kind: Literal["lobby_started", "lobby_closed", "not_found"]
    code: str


InviteLookup = LobbyInvite | GameInvite | InviteUnavailable


def normalize_invite_code(raw: str) -> str | None:
    text = raw.strip().upper()
    if not text:
        return None
    if len(text) == PARTY_CODE_LENGTH and all(char in CODE_ALPHABET for char in text):
        return text
    if len(text) == SHARE_CODE_LENGTH and all(char in CODE_ALPHABET for char in text):
        return text
    return None


def _assist_sections(
    assists: GameAssistsPayload,
    texts: BotTexts,
) -> tuple[list[str], list[str]]:
    enabled_by_key = assists.model_dump()
    enabled = [label for key, label in texts.assists.items() if enabled_by_key[key]]
    disabled = [label for key, label in texts.assists.items() if not enabled_by_key[key]]
    return enabled, disabled


def _assist_section_lines(title: str, labels: list[str]) -> list[str]:
    if not labels:
        return []
    bullets = "\n".join(f"• {label}" for label in labels)
    return [f"<b>{title}</b>", bullets, ""]


def _difficulty_line(texts: BotTexts, difficulty: Difficulty) -> str:
    return texts.difficulty_line.format(level=f"<b>{texts.difficulty[difficulty]}</b>")


def build_lobby_invite_message(invite: LobbyInvite, language: Language) -> str:
    texts = bot_texts(language)
    enabled, disabled = _assist_sections(invite.assists, texts)
    host = html.escape(bot_display_name(invite.host_display_name, language))
    lines = [
        texts.invite.format(host=f"<b>{host}</b>"),
        "",
        texts.players.format(n=f"<b>{invite.player_count}</b>"),
        _difficulty_line(texts, invite.difficulty),
        texts.code.format(code=f"<code>{invite.code}</code>"),
        "",
        *_assist_section_lines(texts.settings_on, enabled),
        *_assist_section_lines(texts.settings_off, disabled),
        texts.open_lobby,
    ]
    return "\n".join(lines)


def build_game_invite_message(invite: GameInvite, language: Language) -> str:
    texts = bot_texts(language)
    name = html.escape(bot_display_name(invite.display_name, language))
    counts = texts.counts.format(
        m=f"<b>{invite.mistakes_count}</b>",
        h=f"<b>{invite.hints_count}</b>",
        p=f"<b>{invite.pencil_count}</b>",
    )
    lines = [
        f"<b>{texts.game_by.format(name=name)}</b>",
        "",
        format_game_when(invite.started_at, language),
        texts.status_line.format(s=f"<b>{texts.status[invite.status]}</b>"),
        _difficulty_line(texts, invite.difficulty),
        texts.time_line.format(t=f"<b>{format_elapsed(invite.elapsed_seconds)}</b>"),
        counts,
        texts.code.format(code=f"<code>{invite.code}</code>"),
        "",
        texts.open_review,
    ]
    return "\n".join(lines)


def _unavailable_template(texts: BotTexts, unavailable: InviteUnavailable) -> str:
    match unavailable.kind:
        case "lobby_started":
            return texts.lobby_started
        case "lobby_closed":
            return texts.lobby_closed
        case "not_found":
            return texts.not_found
        case _:
            assert_never(unavailable.kind)


def build_unavailable_message(unavailable: InviteUnavailable, language: Language) -> str:
    template = _unavailable_template(bot_texts(language), unavailable)
    return template.format(code=f"<code>{unavailable.code}</code>")


def _format_handle(name: str | None) -> str:
    trimmed = (name or "").strip()
    if not trimmed or trimmed == ANONYMOUS_DISPLAY_NAME:
        return ANONYMOUS_DISPLAY_NAME
    return trimmed if trimmed.startswith("@") else f"@{trimmed}"


def _display_name_from_user(username: str | None) -> str:
    return _format_handle(username)


async def _resolve_lobby_invite(session: AsyncSession, code: str) -> InviteLookup:
    party_result = await session.execute(
        select(Party)
        .where(Party.code == code)
        .options(
            selectinload(Party.members),
            selectinload(Party.host),
        ),
    )
    party = party_result.scalar_one_or_none()
    if party is None:
        return InviteUnavailable(kind="not_found", code=code)
    if party.status == PartyStatus.started:
        return InviteUnavailable(kind="lobby_started", code=code)
    if party.status == PartyStatus.cancelled:
        return InviteUnavailable(kind="lobby_closed", code=code)
    host_member = next(
        (member for member in party.members if member.user_id == party.host_user_id),
        None,
    )
    host_name = _format_handle(
        host_member.display_name if host_member is not None else party.host.username,
    )
    return LobbyInvite(
        code=party.code,
        host_display_name=host_name,
        player_count=len(party.members),
        difficulty=party.difficulty,
        assists=GameAssistsPayload.model_validate(party.assists),
    )


async def _resolve_game_invite(session: AsyncSession, code: str) -> InviteLookup:
    game_result = await session.execute(
        select(Game).where(Game.share_code == code).options(selectinload(Game.user)),
    )
    game = game_result.scalar_one_or_none()
    if game is None or game.is_analysis or game.is_lesson:
        return InviteUnavailable(kind="not_found", code=code)
    return GameInvite(
        code=game.share_code,
        display_name=_display_name_from_user(game.user.username),
        difficulty=game.difficulty,
        status=game.status,
        started_at=game.started_at,
        elapsed_seconds=game.elapsed_seconds,
        mistakes_count=game.mistakes_count,
        hints_count=game.hints_count,
        pencil_count=game.pencil_count,
    )


async def resolve_invite_code(session: AsyncSession, raw: str) -> InviteLookup:
    code = normalize_invite_code(raw)
    if code is None:
        return InviteUnavailable(kind="not_found", code=raw.strip().upper() or "?")
    if len(code) == PARTY_CODE_LENGTH:
        return await _resolve_lobby_invite(session, code)
    return await _resolve_game_invite(session, code)
