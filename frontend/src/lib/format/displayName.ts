import { uiText } from "@/content/uiText/index";
import type { Language } from "@/lib/i18n/language";

// The server's stand-in for a player without a Telegram name (ANONYMOUS_DISPLAY_NAME), not a nickname.
const ANONYMOUS_DISPLAY_NAME = "Player";

export function formatDisplayName(displayName: string, language: Language): string {
  return displayName === ANONYMOUS_DISPLAY_NAME ? uiText(language, "common.player") : displayName;
}
