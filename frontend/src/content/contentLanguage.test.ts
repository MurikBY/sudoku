import { describe, expect, it } from "vitest";

import { coachHintText } from "@/content/coachHintCopy";
import { infoGuideCopy } from "@/content/infoGuideCopy";
import { techniquesGuideCopy } from "@/content/techniquesGuideCopy";
import type { CoachHint } from "@/lib/play/coachHint";
import type { Language } from "@/lib/i18n/language";

// Button and screen names as the English interface writes them; BY and UA name them by the dictionary.
const ENGLISH_INTERFACE_NAMES = [
  "Settings",
  "Play with Friends",
  "Create",
  "Join",
  "Lobby",
  "Stats / Games",
  "Continue",
  "abandoned",
  "Highlight mistakes",
  "Board for AI Help",
  "Game Review",
  "Copy",
  "Download",
  "Pencil",
  "Learning",
  "Practice this",
  "Easy",
  "Medium",
  "Hard",
];

// Level names in prose, written the way the English text writes them.
const ENGLISH_LEVEL_WORDS = ["easy", "medium", "hard"];

// The coach speaks to the player with the polite "вы".
const FAMILIAR_COACH_FORMS = ["Паглядзі", "Шукай", "Прыбяры", "Подивись", "Прибери"];

function wholeWord(word: string, flags = "u"): RegExp {
  return new RegExp(`(?<!\\p{L})${word.replace(/[/]/g, "\\/")}(?!\\p{L})`, flags);
}

// Every string a copy object holds; a function is a template, filled with a technique name.
function collectStrings(value: unknown): string[] {
  if (typeof value === "string") {
    return [value];
  }
  if (typeof value === "function") {
    return [String((value as (name: string) => unknown)("X-Wing"))];
  }
  if (Array.isArray(value)) {
    return value.flatMap(collectStrings);
  }
  if (typeof value === "object" && value !== null) {
    return Object.values(value).flatMap(collectStrings);
  }
  return [];
}

function guideAndLearnStrings(language: Language): string[] {
  return [
    ...collectStrings(infoGuideCopy(language)),
    ...collectStrings(techniquesGuideCopy(language)),
  ];
}

function guideAndLearnText(language: Language): string {
  return guideAndLearnStrings(language).join("\n");
}

// Guide's `level` fields hold Difficulty values, which are data and not prose.
function guideAndLearnProse(language: Language): string {
  return guideAndLearnStrings(language)
    .filter((text) => !ENGLISH_LEVEL_WORDS.includes(text))
    .join("\n");
}

function coachHint(patch: Partial<CoachHint>): CoachHint {
  return {
    kind: "technique",
    hints_count: 0,
    elapsed_seconds: 0,
    error_indices: [],
    technique: null,
    house: null,
    house_index: null,
    outline_cells: [],
    focus_cells: [],
    elim_cells: [],
    digit: null,
    digits: [],
    notes_issue: null,
    ...patch,
  };
}

// Hints whose lines cover every sentence the coach addresses to the player.
const COACH_HINTS: { hint: CoachHint; levels: (1 | 2 | 3)[] }[] = [
  { hint: coachHint({ kind: "mistake" }), levels: [1, 2] },
  { hint: coachHint({ kind: "notes", notes_issue: "empty" }), levels: [1, 2, 3] },
  {
    hint: coachHint({ technique: "hidden_single", house: "row", house_index: 0, digit: 5 }),
    levels: [1, 2, 3],
  },
  { hint: coachHint({ technique: "hidden_single", digit: 5 }), levels: [2] },
  {
    hint: coachHint({ technique: "hidden_pair", house: "box", digits: [1, 2] }),
    levels: [1, 2, 3],
  },
];

function coachText(language: Language): string {
  return COACH_HINTS.flatMap(({ hint, levels }) =>
    levels.map((level) => coachHintText(hint, level, language)),
  ).join("\n");
}

describe.each(["be", "uk"] as const)("%s Guide and Learn", (language) => {
  it.each(ENGLISH_INTERFACE_NAMES)("do not name the English control %s", (name) => {
    expect(guideAndLearnText(language)).not.toMatch(wholeWord(name));
  });
});

describe.each(["be", "uk"] as const)("%s Guide and Learn prose", (language) => {
  it.each(ENGLISH_LEVEL_WORDS)("does not name the level %s in English, in any case", (word) => {
    expect(guideAndLearnProse(language)).not.toMatch(wholeWord(word, "iu"));
  });
});

describe("Guide and Learn copy", () => {
  it("names the controls by the dictionary in quotes", () => {
    expect(guideAndLearnText("be")).toContain("Абіраюцца ў «Наладах» перад стартам.");
    expect(guideAndLearnText("uk")).toContain("увімкніть «Олівець» унизу праворуч");
    expect(techniquesGuideCopy("be").practiceThis).toBe("Патрэніравацца");
    expect(techniquesGuideCopy("uk").practiceThis).toBe("Потренуватися");
    expect(guideAndLearnText("be")).toContain(
      "Без пазнак алоўкам на сярэдніх і цяжкіх пазлах рабіць няма чаго.",
    );
    expect(guideAndLearnText("uk")).toContain(
      "Без позначок олівцем на середніх і важких пазлах робити нічого.",
    );
  });
});

describe("coach copy", () => {
  it.each(["be", "uk"] as const)("speaks politely in %s", (language) => {
    const text = coachText(language);
    for (const form of FAMILIAR_COACH_FORMS) {
      expect(text).not.toMatch(wholeWord(form));
    }
  });

  it("uses the polite forms the spec names", () => {
    expect(coachText("be")).toContain("Паглядзіце на пазначаныя клеткі");
    expect(coachText("be")).toContain("Шукайце hidden single");
    expect(coachText("be")).toContain("Прыбярыце ўсіх кандыдатаў, акрамя");
    expect(coachText("uk")).toContain("Подивіться на позначену клітинку");
    expect(coachText("uk")).toContain("Шукайте у рядку 1");
    expect(coachText("uk")).toContain("Приберіть усіх кандидатів, крім");
  });
});
