import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import App from "./App";
import { AppErrorBoundary, FatalErrorScreen } from "@/components/AppErrorBoundary";
import { queryRetryDelayMs, retryQueryFailure } from "@/lib/api/queryLoadStatus";
import { initTelegramBackButton } from "@/lib/telegram/backButton";
import { ensureFreshBuild } from "@/lib/telegram/ensureFreshBuild";
import { isTelegramWebApp } from "@/lib/telegram/isTelegramWebApp";
import { applyStoredAppearance } from "@/lib/appearance/appearance";
import { firstFrameLanguage } from "@/lib/i18n/languageCache";
import { disableTelegramVerticalSwipes } from "@/lib/telegram/disableTelegramVerticalSwipes";
import { lockPortraitOrientation } from "@/lib/telegram/lockPortraitOrientation";
import { syncAppViewportHeight } from "@/lib/telegram/syncAppViewportHeight";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: "always",
      retry: retryQueryFailure,
      retryDelay: queryRetryDelayMs,
    },
  },
});

if (import.meta.env.DEV) {
  const { installDevTelegramStub } = await import("@/lib/telegram/devTelegramStub");
  installDevTelegramStub();
}

window.Telegram?.WebApp?.ready();
applyStoredAppearance();
window.Telegram?.WebApp?.expand();
disableTelegramVerticalSwipes();
lockPortraitOrientation();
syncAppViewportHeight();
if (isTelegramWebApp()) {
  initTelegramBackButton();
}

function mountRoot(tree: ReactNode) {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>{tree}</QueryClientProvider>
    </StrictMode>,
  );
}

void ensureFreshBuild()
  .then(() => {
    document.documentElement.lang = firstFrameLanguage();
    mountRoot(
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>,
    );
  })
  .catch(() => {
    mountRoot(<FatalErrorScreen />);
  });
