import { isLanguage, type Language } from "@/lib/i18n/language";

// A copy of the server's language for the first frame; the server holds the truth.
const LANGUAGE_STORAGE_KEY = "sudoku.language";
// The Guide flag stored country codes here before the language moved to Settings.
const LEGACY_GUIDE_STORAGE_KEY = "sudoku.infoGuide.lang";

export function readCachedLanguage(): Language | null {
  const raw = localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if (raw === null) {
    return null;
  }
  if (!isLanguage(raw)) {
    console.error(`ignoring invalid ${LANGUAGE_STORAGE_KEY}: ${raw}`);
    return null;
  }
  return raw;
}

export function writeCachedLanguage(language: Language): void {
  localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
}

function languageOfLegacyCode(code: string): Language | null {
  switch (code) {
    case "en":
      return "en";
    case "by":
      return "be";
    case "ua":
      return "uk";
    default:
      return null;
  }
}

export function readLegacyGuideLanguage(): Language | null {
  const raw = localStorage.getItem(LEGACY_GUIDE_STORAGE_KEY);
  if (raw === null) {
    return null;
  }
  const language = languageOfLegacyCode(raw);
  if (language === null) {
    console.error(`dropping invalid ${LEGACY_GUIDE_STORAGE_KEY}: ${raw}`);
    removeLegacyGuideLanguage();
  }
  return language;
}

export function removeLegacyGuideLanguage(): void {
  localStorage.removeItem(LEGACY_GUIDE_STORAGE_KEY);
}

export function firstFrameLanguage(): Language {
  return readCachedLanguage() ?? readLegacyGuideLanguage() ?? "en";
}
