import type { Language } from "@/lib/i18n/language";
import type { GameSettings } from "@/lib/play/gameSettings";
import {
  isDefaultSettings,
  settingsFromPreferences,
  settingsToPreferences,
  type UserPreferences,
} from "@/lib/play/preferencesSync";

export type PreferencesHydration = {
  settings: GameSettings;
  language: Language;
  // One PUT carries every value the server is missing; null when it has them all.
  preferencesToSave: UserPreferences | null;
};

// Local difficulty and assists win over server defaults. A Guide language other than
// English wins over the server's English, which may only be the default; any other
// server language is a choice already made and wins over the Guide.
export function planPreferencesHydration(
  remote: UserPreferences,
  localSettings: GameSettings,
  legacyGuideLanguage: Language | null,
): PreferencesHydration {
  const remoteSettings = settingsFromPreferences(remote);
  const keepLocalSettings = isDefaultSettings(remoteSettings) && !isDefaultSettings(localSettings);
  const keepGuideLanguage =
    legacyGuideLanguage !== null && legacyGuideLanguage !== "en" && remote.language === "en";
  const settings = keepLocalSettings ? localSettings : remoteSettings;
  const language = keepGuideLanguage ? legacyGuideLanguage : remote.language;
  return {
    settings,
    language,
    preferencesToSave:
      keepLocalSettings || keepGuideLanguage ? settingsToPreferences(settings, language) : null,
  };
}
