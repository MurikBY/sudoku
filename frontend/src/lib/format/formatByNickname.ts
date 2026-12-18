import { uiText } from "@/content/uiText/index";
import { isAnonymousDisplayName } from "@/lib/format/displayName";
import type { Language } from "@/lib/i18n/language";

function formatNicknameHandle(displayName: string, language: Language): string {
  const trimmed = displayName.trim();
  if (!trimmed) {
    throw new Error("display name is empty");
  }
  if (isAnonymousDisplayName(trimmed)) {
    return uiText(language, "common.player");
  }
  return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
}

export function formatByNickname(displayName: string, language: Language): string {
  return uiText(language, "play.gameBy", { nick: formatNicknameHandle(displayName, language) });
}
