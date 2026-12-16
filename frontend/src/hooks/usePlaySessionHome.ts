import { useCallback, useState, type Dispatch } from "react";

import type { Difficulty, StatsPeriod } from "@/api/types";
import type { PlaySessionHome } from "@/hooks/playSessionTypes";
import type { ScreenAction } from "@/hooks/screenState";
import type { useHomeGames } from "@/hooks/useHomeGames";
import type { GameAssists } from "@/lib/play/gameSettings";
import { assistsFromPayload } from "@/lib/play/preferencesSync";

type UsePlaySessionHomeArgs = {
  homeGames: ReturnType<typeof useHomeGames>;
  dispatch: Dispatch<ScreenAction>;
  difficulty: Difficulty;
  assists: GameAssists;
  loadStats: (period?: StatsPeriod) => void;
  playLockedByOther: boolean;
  playLockIsHeld: () => Promise<boolean>;
  releasePlayLock: () => Promise<void>;
  refreshForeignPlayLock: () => Promise<void>;
  playWithFriends: () => Promise<void>;
};

export function usePlaySessionHome({
  homeGames,
  dispatch,
  difficulty,
  assists,
  loadStats,
  playLockedByOther,
  playLockIsHeld,
  releasePlayLock,
  refreshForeignPlayLock,
  playWithFriends,
}: UsePlaySessionHomeArgs): PlaySessionHome {
  const { resumableGame, startNewGame } = homeGames;
  // Covers the lock and the create call, so nothing can close the New game window in between.
  const [starting, setStarting] = useState(false);

  const handleStartNew = useCallback(async () => {
    setStarting(true);
    try {
      if (!(await playLockIsHeld())) {
        return;
      }
      const started = await startNewGame(difficulty);
      if (!started) {
        await releasePlayLock();
        // Another device may have taken the game between the lock and the create call.
        await refreshForeignPlayLock();
        return;
      }
      dispatch({ type: "startPlay", game: started, assists: { ...assists } });
      void loadStats();
    } finally {
      setStarting(false);
    }
  }, [
    assists,
    difficulty,
    dispatch,
    loadStats,
    playLockIsHeld,
    refreshForeignPlayLock,
    releasePlayLock,
    startNewGame,
  ]);

  const handleContinue = useCallback(async () => {
    if (!resumableGame) {
      return;
    }
    if (!(await playLockIsHeld())) {
      return;
    }
    dispatch({
      type: "startPlay",
      game: resumableGame,
      assists: assistsFromPayload(resumableGame.assists),
    });
  }, [dispatch, playLockIsHeld, resumableGame]);

  return {
    playLocked: playLockedByOther,
    loading: homeGames.loading,
    starting,
    error: homeGames.error,
    actionError: homeGames.actionError,
    reconnecting: homeGames.reconnecting,
    resumableGame,
    clearError: homeGames.clearError,
    clearActionError: homeGames.clearActionError,
    startNew: () => {
      void handleStartNew();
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
