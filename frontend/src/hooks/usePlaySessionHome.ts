import { useCallback, useState, type Dispatch } from "react";

import type { Difficulty, StatsPeriod } from "@/api/types";
import type { PlaySessionHome } from "@/hooks/playSessionTypes";
import type { ScreenAction } from "@/hooks/screenState";
import type { useHomeGames } from "@/hooks/useHomeGames";
import type { PlayLockAttempt } from "@/hooks/usePlayLock";
import type { ErrorMessageKey } from "@/hooks/usePlayLockGate";
import { oneShotErrorMessageKey } from "@/lib/api/apiError";
import type { GameAssists } from "@/lib/play/gameSettings";
import { assistsFromPayload } from "@/lib/play/preferencesSync";

type UsePlaySessionHomeArgs = {
  homeGames: ReturnType<typeof useHomeGames>;
  dispatch: Dispatch<ScreenAction>;
  difficulty: Difficulty;
  assists: GameAssists;
  loadStats: (period?: StatsPeriod) => void;
  playLockedByOther: boolean;
  // A failed check puts its message into the Home action error, named by messageKey.
  ensurePlayLock: (messageKey?: ErrorMessageKey) => Promise<PlayLockAttempt>;
  // The current screen decides what a lock held by another device means: Play goes Home.
  reportLockConflict: () => void;
  releasePlayLock: () => Promise<void>;
  refreshForeignPlayLock: () => Promise<void>;
  playWithFriends: () => Promise<void>;
};

type UseStartGameArgs = Omit<UsePlaySessionHomeArgs, "difficulty" | "playWithFriends">;

// One start for the New Game window and Next puzzle. starting covers the lock and the create
// call, so nothing can close the window or leave the finish screen in between.
function useStartGame({
  homeGames,
  dispatch,
  assists,
  loadStats,
  ensurePlayLock,
  reportLockConflict,
  releasePlayLock,
  refreshForeignPlayLock,
}: UseStartGameArgs) {
  const { startNewGame } = homeGames;
  const [starting, setStarting] = useState(false);

  const startGame = useCallback(
    async (level: Difficulty) => {
      setStarting(true);
      try {
        // The lock check and the create call name their failures the same way.
        const lock = await ensurePlayLock(oneShotErrorMessageKey);
        if (lock === "conflict") {
          reportLockConflict();
          return;
        }
        if (lock === "failed") {
          return;
        }
        const started = await startNewGame(level);
        if (started.status === "started") {
          dispatch({ type: "startPlay", game: started.game, assists: { ...assists } });
          void loadStats();
          return;
        }
        await releasePlayLock();
        // Another device may have taken the game between the lock and the create call.
        await refreshForeignPlayLock();
        if (started.status === "locked") {
          reportLockConflict();
        }
      } finally {
        setStarting(false);
      }
    },
    [
      assists,
      dispatch,
      ensurePlayLock,
      loadStats,
      refreshForeignPlayLock,
      releasePlayLock,
      reportLockConflict,
      startNewGame,
    ],
  );

  return { starting, startGame };
}

export function usePlaySessionHome(args: UsePlaySessionHomeArgs): PlaySessionHome {
  const { homeGames, dispatch, difficulty, ensurePlayLock, playWithFriends } = args;
  const { resumableGame } = homeGames;
  const { starting, startGame } = useStartGame(args);

  const handleContinue = useCallback(async () => {
    if (!resumableGame) {
      return;
    }
    if ((await ensurePlayLock()) !== "acquired") {
      return;
    }
    dispatch({
      type: "startPlay",
      game: resumableGame,
      assists: assistsFromPayload(resumableGame.assists),
    });
  }, [dispatch, ensurePlayLock, resumableGame]);

  return {
    playLocked: args.playLockedByOther,
    loading: homeGames.loading,
    starting,
    error: homeGames.error,
    actionError: homeGames.actionError,
    reconnecting: homeGames.reconnecting,
    resumableGame,
    clearError: homeGames.clearError,
    clearActionError: homeGames.clearActionError,
    startNew: () => {
      void startGame(difficulty);
    },
    startNewWithDifficulty: (level) => {
      void startGame(level);
    },
    continueGame: () => {
      void handleContinue();
    },
    playWithFriends: () => {
      void playWithFriends();
    },
    refreshResumable: homeGames.refreshResumable,
  };
}
