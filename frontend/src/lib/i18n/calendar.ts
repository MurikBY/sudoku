import { uiText } from "@/content/uiText/index";
import type { Language } from "@/lib/i18n/language";

// Own tables instead of Intl: the Belarusian locale is unproven in iOS WebKit.
type Weekdays = readonly [string, string, string, string, string, string, string];
type Months = readonly [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
];

type CalendarNames = {
  // "17 снежня 2026" against "December 17, 2026".
  dayFirst: boolean;
  // From Sunday, as Date.getDay counts.
  weekdays: Weekdays;
  // BY and UA put the month after the day, so it takes the genitive case.
  homeMonths: Months;
  shortMonths: Months;
};

const CALENDAR_NAMES: Record<Language, CalendarNames> = {
  en: {
    dayFirst: false,
    weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    homeMonths: [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ],
    shortMonths: [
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
    ],
  },
  be: {
    dayFirst: true,
    weekdays: ["Нядзеля", "Панядзелак", "Аўторак", "Серада", "Чацвер", "Пятніца", "Субота"],
    homeMonths: [
      "студзеня",
      "лютага",
      "сакавіка",
      "красавіка",
      "мая",
      "чэрвеня",
      "ліпеня",
      "жніўня",
      "верасня",
      "кастрычніка",
      "лістапада",
      "снежня",
    ],
    shortMonths: [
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
    ],
  },
  uk: {
    dayFirst: true,
    weekdays: ["Неділя", "Понеділок", "Вівторок", "Середа", "Четвер", "П’ятниця", "Субота"],
    homeMonths: [
      "січня",
      "лютого",
      "березня",
      "квітня",
      "травня",
      "червня",
      "липня",
      "серпня",
      "вересня",
      "жовтня",
      "листопада",
      "грудня",
    ],
    shortMonths: [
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
    ],
  },
};

// The device's local date, as the Home masthead prints it.
export function formatHomeDate(date: Date, language: Language): string {
  const names = CALENDAR_NAMES[language];
  const weekday = names.weekdays[date.getDay()];
  return `${weekday}, ${formatDayMonthYear(date, names.homeMonths[date.getMonth()], names)}`;
}

function formatDayMonthYear(date: Date, month: string, names: CalendarNames): string {
  if (names.dayFirst) {
    return `${date.getDate()} ${month} ${date.getFullYear()}`;
  }
  return `${month} ${date.getDate()}, ${date.getFullYear()}`;
}

function formatShortDate(date: Date, language: Language): string {
  const names = CALENDAR_NAMES[language];
  return formatDayMonthYear(date, names.shortMonths[date.getMonth()], names);
}

function formatClockTime(date: Date): string {
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `${hours}:${minutes}`;
}

// When a game or a party started, in the device's local time.
export function formatGameStartedAt(startedAtIso: string, language: Language): string {
  const startedAt = new Date(startedAtIso);
  if (Number.isNaN(startedAt.getTime())) {
    throw new Error(`invalid game started_at: ${startedAtIso}`);
  }
  return uiText(language, "games.when", {
    date: formatShortDate(startedAt, language),
    time: formatClockTime(startedAt),
  });
}
