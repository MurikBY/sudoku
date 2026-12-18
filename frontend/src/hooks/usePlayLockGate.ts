import { useCallback, useRef, useState } from "react";

import { fetchPlayLockStatus } from "@/api/playLock";
import { usePlayLock, type PlayLockAttempt } from "@/hooks/usePlayLock";
import { apiErrorMessageKey } from "@/lib/api/apiError";
import { bestEffort } from "@/lib/api/bestEffort";
import type { UiTextKey } from "@/content/uiText/en";

export type ErrorMessageKey = (error: unknown) => UiTextKey;

// Returns what to do about a lost lock, or null to stay on the current screen.
export type LockConflictHandler = () => (() => void) | null;

type UsePlayLockGateArgs = {
  onError: (message: UiTextKey) => void;
};

export function usePlayLockGate({ onError }: UsePlayLockGateArgs) {
  const conflictHandlerRef = useRef<LockConflictHandler>(() => null);
  // Stays set until the next acquire, so a second watcher does not call leaveParty again.
  const conflictHandledRef = useRef(false);
  const [playLockedByOther, setPlayLockedByOther] = useState(false);

  const reportLockConflict = useCallback(() => {
    if (conflictHandledRef.current) {
      return;
    }
    const resolveConflict = conflictHandlerRef.current();
    if (resolveConflict === null) {
      return;
    }
    conflictHandledRef.current = true;
    resolveConflict();
  }, []);

  const setLockConflictHandler = useCallback((handler: LockConflictHandler) => {
    conflictHandlerRef.current = handler;
  }, []);

  const { acquire, release: releasePlayLock } = usePlayLock({ onLostLock: reportLockConflict });

  const acquirePlayLock = useCallback(async () => {
    const acquired = await acquire();
    if (acquired) {
      conflictHandledRef.current = false;
    }
    return acquired;
  }, [acquire]);

  // messageKey names a failed check; the start of a game passes oneShotErrorMessageKey.
  const ensurePlayLock = useCallback(
    async (messageKey: ErrorMessageKey = apiErrorMessageKey): Promise<PlayLockAttempt> => {
      try {
        const acquired = await acquirePlayLock();
        if (!acquired) {
          setPlayLockedByOther(true);
          return "conflict";
        }
        setPlayLockedByOther(false);
        return "acquired";
      } catch (error) {
        onError(messageKey(error));
        return "failed";
      }
    },
    [acquirePlayLock, onError],
  );

  const playLockIsHeld = useCallback(async () => {
    return (await ensurePlayLock()) === "acquired";
  }, [ensurePlayLock]);

  const refreshForeignPlayLock = useCallback(async () => {
    await bestEffort("keep last known lock UI; click path still enforces", async () => {
      const status = await fetchPlayLockStatus();
      setPlayLockedByOther(status.locked && !status.is_holder);
    });
  }, []);

  return {
    playLockedByOther,
    acquirePlayLock,
    releasePlayLock,
    ensurePlayLock,
    playLockIsHeld,
    refreshForeignPlayLock,
    reportLockConflict,
    setLockConflictHandler,
  };
}
