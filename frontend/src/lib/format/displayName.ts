import { uiText } from "@/content/uiText/index";
import type { Language } from "@/lib/i18n/language";

// The server's stand-in for a player without a Telegram name (ANONYMOUS_DISPLAY_NAME), not a nickname.
const ANONYMOUS_DISPLAY_NAME = "Player";

export function isAnonymousDisplayName(displayName: string): boolean {
  return displayName === ANONYMOUS_DISPLAY_NAME;
}

export function formatDisplayName(displayName: string, language: Language): string {
  return isAnonymousDisplayName(displayName) ? uiText(language, "common.player") : displayName;
}
