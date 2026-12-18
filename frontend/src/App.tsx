import { Suspense, useCallback, useReducer } from "react";

import { ActiveScreen } from "@/AppScreens";
import { LanguageProvider } from "@/components/LanguageProvider";
import { uiText } from "@/content/uiText/index";
import { Layout } from "@/components/Layout";
import { useGameSettings } from "@/hooks/useGameSettings";
import { usePlaySession } from "@/hooks/usePlaySession";
import { initialScreenState, screenReducer } from "@/hooks/screenState";
import { useStats } from "@/hooks/useStats";
import { useTelegramBack } from "@/hooks/useTelegramBack";
import { useUiText } from "@/hooks/useUiText";
import { isTelegramWebApp } from "@/lib/telegram/isTelegramWebApp";

function SecondaryScreenFallback({ onBack }: { onBack: () => void }) {
  const { t } = useUiText();
  useTelegramBack(onBack);
  return (
    <Layout bare>
      <p className="gazette-guide-paragraph">{t("common.loading")}</p>
    </Layout>
  );
}

export default function App() {
  // Outside Telegram there is no player, so no language: the sentence stays English.
  if (!isTelegramWebApp()) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6 text-center text-sm text-muted-foreground">
        {uiText("en", "err.outside")}
      </div>
    );
  }

  return <TelegramApp />;
}

function TelegramApp() {
  const [screen, dispatch] = useReducer(screenReducer, initialScreenState);
  const settings = useGameSettings();
  const stats = useStats();
  const { loadStats } = stats;
  const session = usePlaySession({
    screen,
    dispatch,
    difficulty: settings.difficulty,
    assists: settings.assists,
    setDifficulty: settings.setDifficulty,
    loadStats,
  });

  const openStats = useCallback(() => {
    dispatch({ type: "openStats" });
    void loadStats();
  }, [loadStats]);

  return (
    <LanguageProvider language={settings.language} setLanguage={settings.setLanguage}>
      <Suspense fallback={<SecondaryScreenFallback onBack={session.leave.home} />}>
        <ActiveScreen screen={screen} app={{ dispatch, settings, stats, session, openStats }} />
      </Suspense>
    </LanguageProvider>
  );
}
