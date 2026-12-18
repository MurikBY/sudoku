import type { Language } from "@/lib/i18n/language";

const DECIMAL_SEPARATOR: Record<Language, string> = {
  en: ".",
  be: ",",
  uk: ",",
};

export function winRatePercentValue(winRate: number | null): number | null {
  if (winRate === null) {
    return null;
  }
  return Math.round(winRate * 100);
}

export function formatOptionalAverage(value: number | null, language: Language): string {
  if (value === null) {
    return "–";
  }
  if (value > 5) {
    return String(Math.round(value));
  }
  if (Number.isInteger(value)) {
    return String(value);
  }
  return value.toFixed(1).replace(".", DECIMAL_SEPARATOR[language]);
}
