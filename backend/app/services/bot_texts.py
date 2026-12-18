from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass

from app.models.enums import Difficulty, GameStatus, Language

BRAND = "The Daily Sudoku"


# Templates are plain text: callers put HTML markup on the values they fill in.
# Level, status, board help, "Difficulty:" and "Player" repeat the frontend dictionary
# (diff.*, status.*, assist.*, common.diffLine, common.player): the backend does not import it.
@dataclass(frozen=True, slots=True)
class BotTexts:
    menu: str
    start: str
    start_button: str
    no_link: str
    invite: str
    players: str
    code: str
    difficulty_line: str
    settings_on: str
    settings_off: str
    open_lobby: str
    join_button: str
    game_by: str
    status_line: str
    time_line: str
    counts: str
    open_review: str
    review_button: str
    lobby_started: str
    lobby_closed: str
    not_found: str
    party_done: str
    party_lobby: str
    party_button: str
    top10: str
    export_caption: str
    player: str
    difficulty: Mapping[Difficulty, str]
    status: Mapping[GameStatus, str]
    # Keyed by the GameAssistsPayload fields, in the order the lobby invite lists them.
    assists: Mapping[str, str]
    short_months: tuple[str, ...]


EN_BOT_TEXTS = BotTexts(
    menu="Play Sudoku",
    start="Welcome to {brand}.\nOne grid. One quiet puzzle. Tap {button}",
    start_button="<b>Play Sudoku</b>",
    no_link="Could not build an app link right now. Try again in a moment.",
    invite="{host} invites you to join their Sudoku lobby.",
    players="Players in lobby: {n}",
    code="Code: {code}",
    difficulty_line="Difficulty: {level}",
    settings_on="Settings on",
    settings_off="Settings off",
    open_lobby="Tap below to open the lobby.",
    join_button="Join lobby",
    game_by="Game by {name}",
    status_line="Status: {s}",
    time_line="Time: {t}",
    counts="Mistakes: {m} · Hints: {h} · Pencil: {p}",
    open_review="Tap below to open Game Review.",
    review_button="Open Game Review",
    lobby_started="Lobby {code} has already started and is no longer accepting players.",
    lobby_closed="Lobby {code} is closed.",
    not_found="No lobby or game found for code {code}.",
    party_done="{name} finished the party puzzle in {t}.",
    party_lobby="Lobby: {code} · {when}",
    party_button="View party results",
    top10="You were pushed out of the {level} Top 10. Play a clean game to climb back.",
    export_caption="Board export {code}",
    player="Player",
    difficulty={
        Difficulty.easy: "Easy",
        Difficulty.medium: "Medium",
        Difficulty.hard: "Hard",
    },
    status={
        GameStatus.in_progress: "In progress",
        GameStatus.completed: "Completed",
        GameStatus.abandoned: "Abandoned",
    },
    assists={
        "pencil": "Pencil marks",
        "highlight_peers": "Highlight row / column / box",
        "highlight_same_digit": "Highlight same digit",
        "mistake_feedback": "Highlight mistakes",
        "dim_completed_digits": "Dim completed digits",
        "unit_complete_animation": "Flash completed r/c/b",
        "auto_clear_notes": "Auto-clear notes",
        "sticky_digit": "Long-press to lock digit",
    },
    short_months=(
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
    ),
)

BE_BOT_TEXTS = BotTexts(
    menu="Гуляць у судоку",
    start="Вітаем у {brand}.\nАдна сетка. Адзін спакойны пазл. Націсніце {button}",
    start_button="«Гуляць у судоку»",
    no_link="Не атрымалася стварыць спасылку на праграму. Паспрабуйце крыху пазней.",
    invite="{host} запрашае вас у лобі судоку.",
    players="Гульцоў у лобі: {n}",
    code="Код: {code}",
    difficulty_line="Узровень: {level}",
    settings_on="Уключаныя налады",
    settings_off="Выключаныя налады",
    open_lobby="Лобі – па кнопцы ніжэй.",
    join_button="Увайсці ў лобі",
    game_by="Гульня {name}",
    status_line="Статус: {s}",
    time_line="Час: {t}",
    counts="Памылкі: {m} · Падказкі: {h} · Пазнакі: {p}",
    open_review="Разбор гульні – па кнопцы ніжэй.",
    review_button="Адкрыць разбор гульні",
    lobby_started="Лобі {code} ужо пачало гульню і больш не прымае гульцоў.",
    lobby_closed="Лобі {code} закрыта.",
    not_found="Па кодзе {code} нічога не знойдзена.",
    party_done="{name}: пазл партыі развязаны за {t}.",
    party_lobby="Лобі: {code} · {when}",
    party_button="Вынікі партыі",
    top10="Вас выцеснілі з топ-10 «{level}». Згуляйце чыста, каб вярнуцца.",
    export_caption="Экспарт дошкі {code}",
    player="Гулец",
    difficulty={
        Difficulty.easy: "Лёгкі",
        Difficulty.medium: "Сярэдні",
        Difficulty.hard: "Цяжкі",
    },
    status={
        GameStatus.in_progress: "У працэсе",
        GameStatus.completed: "Завершана",
        GameStatus.abandoned: "Пакінута",
    },
    assists={
        "pencil": "Пазнакі алоўкам",
        "highlight_peers": "Падсвечваць лініі і квадрат",
        "highlight_same_digit": "Падсвечваць такія ж лічбы",
        "mistake_feedback": "Паказваць памылкі",
        "dim_completed_digits": "Прыглушаць гатовыя лічбы",
        "unit_complete_animation": "Успышка пры запаўненні",
        "auto_clear_notes": "Аўтаачыстка пазнак",
        "sticky_digit": "Утрыманне фіксуе лічбу",
    },
    short_months=(
        "студз.",
        "лют.",
        "сак.",
        "крас.",
        "мая",
        "чэрв.",
        "ліп.",
        "жн.",
        "вер.",
        "кастр.",
        "ліст.",
        "снеж.",
    ),
)

UK_BOT_TEXTS = BotTexts(
    menu="Грати в судоку",
    start="Вітаємо в {brand}.\nОдна сітка. Один спокійний пазл. Натисніть {button}",
    start_button="«Грати в судоку»",
    no_link="Не вдалося створити посилання на застосунок. Спробуйте трохи згодом.",
    invite="{host} запрошує вас у лобі судоку.",
    players="Гравців у лобі: {n}",
    code="Код: {code}",
    difficulty_line="Складність: {level}",
    settings_on="Увімкнені налаштування",
    settings_off="Вимкнені налаштування",
    open_lobby="Лобі – за кнопкою нижче.",
    join_button="Увійти в лобі",
    game_by="Гра {name}",
    status_line="Статус: {s}",
    time_line="Час: {t}",
    counts="Помилки: {m} · Підказки: {h} · Позначки: {p}",
    open_review="Розбір гри – за кнопкою нижче.",
    review_button="Відкрити розбір гри",
    lobby_started="Лобі {code} уже почало гру й більше не приймає гравців.",
    lobby_closed="Лобі {code} закрито.",
    not_found="За кодом {code} нічого не знайдено.",
    party_done="{name}: пазл партії розв’язано за {t}.",
    party_lobby="Лобі: {code} · {when}",
    party_button="Результати партії",
    top10="Вас витіснили з топ-10 «{level}». Зіграйте чисто, щоб повернутися.",
    export_caption="Експорт дошки {code}",
    player="Гравець",
    difficulty={
        Difficulty.easy: "Легка",
        Difficulty.medium: "Середня",
        Difficulty.hard: "Важка",
    },
    status={
        GameStatus.in_progress: "У процесі",
        GameStatus.completed: "Завершена",
        GameStatus.abandoned: "Покинута",
    },
    assists={
        "pencil": "Позначки олівцем",
        "highlight_peers": "Підсвічувати лінії й квадрат",
        "highlight_same_digit": "Підсвічувати однакові цифри",
        "mistake_feedback": "Показувати помилки",
        "dim_completed_digits": "Приглушувати готові цифри",
        "unit_complete_animation": "Спалах при заповненні",
        "auto_clear_notes": "Автоочищення позначок",
        "sticky_digit": "Утримання фіксує цифру",
    },
    short_months=(
        "січ.",
        "лют.",
        "бер.",
        "квіт.",
        "трав.",
        "черв.",
        "лип.",
        "серп.",
        "вер.",
        "жовт.",
        "лист.",
        "груд.",
    ),
)

BOT_TEXTS: Mapping[Language, BotTexts] = {
    Language.en: EN_BOT_TEXTS,
    Language.be: BE_BOT_TEXTS,
    Language.uk: UK_BOT_TEXTS,
}


def bot_texts(language: Language) -> BotTexts:
    return BOT_TEXTS[language]
