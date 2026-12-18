import { useEffect } from "react";

import type { UiTextKey } from "@/content/uiText/en";
import { useUiText } from "@/hooks/useUiText";

type ErrorBannerProps = {
  message: UiTextKey;
  reconnecting?: boolean;
  onAutoClear?: () => void;
};

const AUTO_CLEAR_MS = 5000;

export function ErrorBanner({ message, reconnecting = false, onAutoClear }: ErrorBannerProps) {
  const { t } = useUiText();
  useEffect(() => {
    if (reconnecting || !onAutoClear) {
      return undefined;
    }
    const timeoutId = window.setTimeout(onAutoClear, AUTO_CLEAR_MS);
    return () => window.clearTimeout(timeoutId);
  }, [message, onAutoClear, reconnecting]);

  return (
    <div className="flex items-start justify-between gap-3 border border-destructive/40 bg-[color-mix(in_srgb,var(--destructive)_6%,transparent)] px-3 py-3 text-sm">
      <span className="font-mono tracking-wide text-destructive">
        {t(message)}
        {reconnecting ? t("common.reconnecting") : null}
      </span>
    </div>
  );
}
