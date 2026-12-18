import { useState } from "react";

import { resetPlayData } from "@/api/users";
import { apiErrorMessageKey } from "@/lib/api/apiError";
import type { UiTextKey } from "@/content/uiText/en";
import { useUiText } from "@/hooks/useUiText";

// Telegram labels the OK and Cancel buttons in its own language.
function confirmResetPlayData(message: string): Promise<boolean> {
  const showConfirm = window.Telegram?.WebApp?.showConfirm;
  if (typeof showConfirm === "function") {
    return new Promise((resolve) => {
      showConfirm(message, (confirmed) => {
        resolve(confirmed);
      });
    });
  }
  return Promise.resolve(window.confirm(message));
}

export function usePlayDataReset(onPlayDataReset: () => void) {
  const { t } = useUiText();
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState<UiTextKey | null>(null);

  const requestReset = async () => {
    if (resetBusy) {
      return;
    }
    const confirmed = await confirmResetPlayData(t("stats.resetConfirm"));
    if (!confirmed) {
      return;
    }
    setResetBusy(true);
    setResetError(null);
    try {
      await resetPlayData();
      onPlayDataReset();
    } catch (caught) {
      setResetError(apiErrorMessageKey(caught));
    } finally {
      setResetBusy(false);
    }
  };

  return { resetBusy, resetError, requestReset };
}
