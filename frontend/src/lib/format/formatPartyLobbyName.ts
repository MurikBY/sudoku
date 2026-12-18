import { formatGameStartedAt } from "@/lib/i18n/calendar";
import type { Language } from "@/lib/i18n/language";

export function formatPartyLobbyName(
  code: string,
  startedAtIso: string,
  language: Language,
): string {
  return `${code} · ${formatGameStartedAt(startedAtIso, language)}`;
}
