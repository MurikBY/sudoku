import { useCallback, useEffect, useRef, useState } from "react";

import { fetchPreferences, savePreferences } from "@/api/users";
import type { Difficulty } from "@/api/types";
import type { Language } from "@/lib/i18n/language";
import {
  firstFrameLanguage,
  readLegacyGuideLanguage,
  removeLegacyGuideLanguage,
  writeCachedLanguage,
} from "@/lib/i18n/languageCache";
import {
  ASSIST_ROWS,
  loadGameSettings,
  saveGameSettings,
  toggleAssist,
  type AssistKey,
  type GameAssists,
  type GameSettings,
} from "@/lib/play/gameSettings";
import {
  planPreferencesHydration,
  type PreferencesHydration,
} from "@/lib/play/preferencesHydration";
import { settingsToPreferences, type UserPreferences } from "@/lib/play/preferencesSync";

const SYNC_DEBOUNCE_MS = 400;

// null when GET fails: the first-frame language and the legacy Guide key stay as they are.
async function fetchHydration(
  localSettings: GameSettings,
  isCancelled: () => boolean,
): Promise<PreferencesHydration | null> {
  let remote: UserPreferences;
  try {
    remote = await fetchPreferences();
  } catch {
    return null;
  }
  if (isCancelled()) {
    return null;
  }
  const hydration = planPreferencesHydration(remote, localSettings, readLegacyGuideLanguage());
  if (hydration.preferencesToSave === null) {
    removeLegacyGuideLanguage();
    return hydration;
  }
  try {
    await savePreferences(hydration.preferencesToSave);
    removeLegacyGuideLanguage();
  } catch {
    // The legacy key stays, so the next start moves it again; the choice stays local.
  }
  return hydration;
}

export function useGameSettings() {
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const [language, setLanguage] = useState<Language>(firstFrameLanguage);
  const [hydrated, setHydrated] = useState(false);
  const skipNextRemoteSyncRef = useRef(true);

  useEffect(() => {
    let cancelled = false;

    async function hydrateFromServer() {
      const localSettings = loadGameSettings();
      const hydration = await fetchHydration(localSettings, () => cancelled);
      if (cancelled) {
        return;
      }
      skipNextRemoteSyncRef.current = true;
      if (hydration === null) {
        setSettings(localSettings);
      } else {
        setSettings(hydration.settings);
        setLanguage(hydration.language);
      }
      setHydrated(true);
    }

    void hydrateFromServer();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    if (!hydrated) {
      return undefined;
    }
    saveGameSettings(settings);
    writeCachedLanguage(language);
    if (skipNextRemoteSyncRef.current) {
      skipNextRemoteSyncRef.current = false;
      return undefined;
    }
    const timeoutId = window.setTimeout(() => {
      void savePreferences(settingsToPreferences(settings, language)).catch(() => {
        // cache stays local; next change retries
      });
    }, SYNC_DEBOUNCE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [hydrated, settings, language]);

  const setDifficulty = useCallback((difficulty: Difficulty) => {
    setSettings((current) => ({ ...current, difficulty }));
  }, []);

  const setAssist = useCallback((key: AssistKey) => {
    setSettings((current) => ({
      ...current,
      assists: toggleAssist(current.assists, key),
    }));
  }, []);

  return {
    settings,
    assists: settings.assists as GameAssists,
    difficulty: settings.difficulty,
    language,
    assistRows: ASSIST_ROWS,
    hydrated,
    setDifficulty,
    setAssist,
    setLanguage,
  };
}
