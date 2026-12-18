import { useCallback, useState, type Dispatch, type RefObject } from "react";

import { abandonGame } from "@/api/games";
import type { Game, GameReview, StatsPeriod } from "@/api/types";
import type { PlaySessionLeave, PlaySessionReview } from "@/hooks/playSessionTypes";
import type { ScreenAction, ScreenState } from "@/hooks/screenState";
import type { RunScreenExit } from "@/hooks/useScreenExitGuard";
import { bestEffort } from "@/lib/api/bestEffort";
import type { GameAssists } from "@/lib/play/gameSettings";

type UsePlaySessionNavigationArgs = {
  screen: ScreenState;
  dispatch: Dispatch<ScreenAction>;
  activeGameRef: RefObject<Game | null>;
  releasePlayLock: () => Promise<void>;
  refreshResumable: () => Promise<unknown>;
  loadStats: (period?: StatsPeriod) => void;
  runScreenExit: RunScreenExit;
};

type UsePlayLeavesArgs = Omit<UsePlaySessionNavigationArgs, "screen" | "loadStats"> & {
  openReview: (review: GameReview) => void;
};

function abandonsOnLeave(game: Game | null): game is Game {
  return game !== null && (game.is_analysis || game.is_lesson) && game.status === "in_progress";
}

// A leave awaits the server before it dispatches; the flag lets the screen being left refuse
// taps meanwhile, such as Next puzzle on the finish screen.
function useLeaveInProgress(runScreenExit: RunScreenExit) {
  const [leaveInProgress, setLeaveInProgress] = useState(false);
  const runLeave = useCallback(
    (leave: () => Promise<void>) => {
      runScreenExit(async () => {
        setLeaveInProgress(true);
        try {
          await leave();
        } finally {
          setLeaveInProgress(false);
        }
      });
    },
    [runScreenExit],
  );
  return { leaveInProgress, runLeave };
}

// Leaving a screen lets the play lock go first, so a game is held only while it is on screen.
function usePlayLeaves({
  dispatch,
  activeGameRef,
  releasePlayLock,
  refreshResumable,
  runScreenExit,
  openReview,
}: UsePlayLeavesArgs): PlaySessionLeave {
  const { leaveInProgress, runLeave } = useLeaveInProgress(runScreenExit);

  const leavePlayTo = useCallback(
    (nextScreen: "home" | "rating") => {
      runLeave(async () => {
        const game = activeGameRef.current;
        if (abandonsOnLeave(game)) {
          await bestEffort("abandon when leaving analysis or a lesson", () =>
            abandonGame(game.id, game.elapsed_seconds),
          );
        }
        await releasePlayLock();
        dispatch({ type: "leave", to: nextScreen });
        void refreshResumable();
      });
    },
    [activeGameRef, dispatch, refreshResumable, releasePlayLock, runLeave],
  );

  const goHome = useCallback(() => {
    leavePlayTo("home");
  }, [leavePlayTo]);

  const openRating = useCallback(() => {
    leavePlayTo("rating");
  }, [leavePlayTo]);

  // From the finish screen: the game is over, so the lock goes before Review opens.
  const leaveToReview = useCallback(
    (review: GameReview) => {
      runLeave(async () => {
        await releasePlayLock();
        openReview(review);
      });
    },
    [openReview, releasePlayLock, runLeave],
  );

  return { home: goHome, rating: openRating, review: leaveToReview, inProgress: leaveInProgress };
}

export function usePlaySessionNavigation({
  screen,
  dispatch,
  activeGameRef,
  releasePlayLock,
  refreshResumable,
  loadStats,
  runScreenExit,
}: UsePlaySessionNavigationArgs) {
  const startPartyGame = useCallback(
    ({ game, assists }: { game: Game; assists: GameAssists }) => {
      dispatch({ type: "startPlay", game, assists });
      void loadStats();
      void refreshResumable();
    },
    [dispatch, loadStats, refreshResumable],
  );

  const openPartyResults = useCallback(
    (partyId: string) => {
      void releasePlayLock();
      dispatch({ type: "openPartyResults", partyId });
      void loadStats();
    },
    [dispatch, loadStats, releasePlayLock],
  );

  const openReview = useCallback(
    (review: GameReview) => {
      dispatch({ type: "openReview", review });
    },
    [dispatch],
  );

  const leave = usePlayLeaves({
    dispatch,
    activeGameRef,
    releasePlayLock,
    refreshResumable,
    runScreenExit,
    openReview,
  });

  const backFromReview = useCallback(() => {
    const partyId = screen.name === "review" ? screen.review.party_id : null;
    if (partyId) {
      openPartyResults(partyId);
      return;
    }
    dispatch({ type: "backFromReview" });
  }, [dispatch, openPartyResults, screen]);

  const review: PlaySessionReview = {
    back: backFromReview,
    open: openReview,
    openParty: openPartyResults,
  };
  return { startPartyGame, openPartyResults, review, leave };
}
