from dataclasses import fields
from string import Formatter

import pytest

from app.models.enums import Difficulty, GameStatus, Language
from app.schemas.preferences import GameAssistsPayload
from app.services.bot_texts import BOT_TEXTS, EN_BOT_TEXTS, BotTexts, bot_texts

TEMPLATE_FIELDS = [
    field.name for field in fields(BotTexts) if isinstance(getattr(EN_BOT_TEXTS, field.name), str)
]


def _placeholders(template: str) -> set[str]:
    return {name for _text, name, _spec, _conv in Formatter().parse(template) if name is not None}


def test_every_language_has_its_texts() -> None:
    assert set(BOT_TEXTS) == set(Language)


@pytest.mark.parametrize("field_name", TEMPLATE_FIELDS)
def test_templates_have_the_same_places_in_every_language(field_name: str) -> None:
    english = _placeholders(getattr(bot_texts(Language.en), field_name))
    for language in (Language.be, Language.uk):
        assert _placeholders(getattr(bot_texts(language), field_name)) == english


@pytest.mark.parametrize("language", list(Language))
def test_no_text_is_empty(language: Language) -> None:
    texts = bot_texts(language)
    strings = [getattr(texts, name) for name in TEMPLATE_FIELDS]
    strings += [*texts.difficulty.values(), *texts.status.values(), *texts.assists.values()]
    strings += list(texts.short_months)
    assert all(text.strip() for text in strings)


@pytest.mark.parametrize("language", list(Language))
def test_labels_cover_every_level_status_and_board_help(language: Language) -> None:
    texts = bot_texts(language)
    assert set(texts.difficulty) == set(Difficulty)
    assert set(texts.status) == set(GameStatus)
    assert list(texts.assists) == list(GameAssistsPayload.model_fields)
    assert len(texts.short_months) == 12


@pytest.mark.parametrize("language", list(Language))
def test_start_names_the_menu_button(language: Language) -> None:
    texts = bot_texts(language)
    assert texts.menu in texts.start_button
