import { describe, expect, it } from "vitest";

import { BE_UI_TEXT } from "@/content/uiText/be";
import { EN_UI_TEXT, type UiTextKey } from "@/content/uiText/en";
import { templatePlaces } from "@/content/uiText/fillTemplate";
import { uiText } from "@/content/uiText/index";
import { UK_UI_TEXT } from "@/content/uiText/uk";

const DICTIONARIES = { en: EN_UI_TEXT, be: BE_UI_TEXT, uk: UK_UI_TEXT };
const KEYS = Object.keys(EN_UI_TEXT) as UiTextKey[];

function sortedPlaces(template: string): string[] {
  return [...templatePlaces(template)].sort();
}

describe("ui text dictionaries", () => {
  it("have the same keys in every language", () => {
    expect(Object.keys(BE_UI_TEXT).sort()).toEqual([...KEYS].sort());
    expect(Object.keys(UK_UI_TEXT).sort()).toEqual([...KEYS].sort());
  });

  it("use the same {places} in every language", () => {
    const mismatched = KEYS.filter((key) => {
      const english = sortedPlaces(EN_UI_TEXT[key]);
      return (
        sortedPlaces(BE_UI_TEXT[key]).join() !== english.join() ||
        sortedPlaces(UK_UI_TEXT[key]).join() !== english.join()
      );
    });
    expect(mismatched).toEqual([]);
    expect(sortedPlaces(UK_UI_TEXT["newgame.warn"])).toEqual(["level", "time"]);
  });

  it("have no empty text", () => {
    for (const [language, dictionary] of Object.entries(DICTIONARIES)) {
      const empty = KEYS.filter((key) => dictionary[key].trim() === "");
      expect(empty, language).toEqual([]);
    }
  });

  it("join the previous rating place to its word, so «#7)» never wraps alone", () => {
    for (const [language, dictionary] of Object.entries(DICTIONARIES)) {
      expect(dictionary["done.moved"], language).toMatch(/\u00a0#\{prev\}\)$/);
    }
  });
});

describe("uiText", () => {
  it("fills the template of the chosen language", () => {
    expect(uiText("be", "home.learning", { done: 3, total: 99 })).toBe("Навучанне (3/99)");
    expect(uiText("uk", "settings.language")).toBe("Мова");
    expect(uiText("en", "common.reconnecting")).toBe(" · reconnecting…");
  });

  it("throws when a template is read without its values", () => {
    expect(() => uiText("en", "home.learning")).toThrow("has no value for {done}");
  });
});
