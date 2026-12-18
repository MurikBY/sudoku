import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { createGame, fetchResumableGame } from "@/api/games";
import type { Difficulty, Game } from "@/api/types";
import {
  ApiError,
  apiErrorMessageKey,
  isPlayLockedError,
  isRetryableApiError,
} from "@/lib/api/apiError";
import { queryInFlight, queryLoadError, queryLoadReconnecting } from "@/lib/api/queryLoadStatus";
import type { UiTextKey } from "@/content/uiText/en";

const RESUMABLE_GAME_QUERY_KEY = ["resumable-game"] as const;

// locked: another device holds the play lock, so the create call was refused.
export type StartGameResult =
  { status: "started"; game: Game } | { status: "locked" } | { status: "failed" };

// A create call is not repeated by itself, so a lost connection does not promise a retry.
function startErrorKey(error: unknown): UiTextKey {
  if (error instanceof ApiError && error.kind === "network") {
    return "err.offline";
  }
  return apiErrorMessageKey(error);
}

export function useHomeGames() {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<UiTextKey | null>(null);
  const [dismissedReason, setDismissedReason] = useState<unknown>(undefined);
  const resumableQuery = useQuery({
    queryKey: RESUMABLE_GAME_QUERY_KEY,
    queryFn: () => fetchResumableGame(),
  });
  const { refetch } = resumableQuery;

  const dismissQueryError = useCallback(() => {
    const snapshot = queryClient.getQueryState<Game | null>(RESUMABLE_GAME_QUERY_KEY);
    setDismissedReason(snapshot?.fetchFailureReason ?? snapshot?.error ?? null);
  }, [queryClient]);

  const refreshResumable = useCallback(async () => {
    const result = await refetch();
    if (result.isError) {
      return null;
    }
    return result.data ?? null;
  }, [refetch]);

  const startNewGame = useCallback(
    async (difficulty: Difficulty): Promise<StartGameResult> => {
      setActionError(null);
      dismissQueryError();
      try {
        const game = await createGame(difficulty);
        queryClient.setQueryData<Game | null>(RESUMABLE_GAME_QUERY_KEY, null);
        return { status: "started", game };
      } catch (createError) {
        if (isPlayLockedError(createError)) {
          return { status: "locked" };
        }
        setActionError(startErrorKey(createError));
        return { status: "failed" };
      }
    },
    [dismissQueryError, queryClient],
  );

  const reason = resumableQuery.failureReason ?? resumableQuery.error;
  const visibleQueryError =
    reason != null && reason !== dismissedReason ? queryLoadError(resumableQuery) : null;
  const resumableGame =
    resumableQuery.isError &&
    resumableQuery.error != null &&
    !isRetryableApiError(resumableQuery.error)
      ? null
      : (resumableQuery.data ?? null);

  return {
    resumableGame,
    loading: queryInFlight(resumableQuery),
    actionError,
    error: actionError ?? visibleQueryError,
    reconnecting:
      actionError === null && visibleQueryError !== null && queryLoadReconnecting(resumableQuery),
    refreshResumable,
    startNewGame,
    setError: setActionError,
    clearActionError: () => setActionError(null),
    clearError: () => {
      setActionError(null);
      dismissQueryError();
    },
  };
}
