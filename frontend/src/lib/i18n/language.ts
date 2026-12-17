export type Language = "en" | "be" | "uk";

export const LANGUAGES: readonly Language[] = ["en", "be", "uk"];

// The codes are ISO 639-1 language codes; the badge on screen is the country the player knows.
export const LANGUAGE_BADGE: Record<Language, string> = {
  en: "EN",
  be: "BY",
  uk: "UA",
};

export function isLanguage(value: unknown): value is Language {
  return value === "en" || value === "be" || value === "uk";
}

// Each language is named in its own words, whatever the interface language is.
export const LANGUAGE_NATIVE_NAME: Record<Language, string> = {
  en: "English",
  be: "Беларуская",
  uk: "Українська",
};
