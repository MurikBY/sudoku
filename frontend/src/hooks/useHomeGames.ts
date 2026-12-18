import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { createGame, fetchResumableGame } from "@/api/games";
import type { Difficulty, Game } from "@/api/types";
import { apiErrorMessageKey, isPlayLockedError, isRetryableApiError } from "@/lib/api/apiError";
import { queryInFlight, queryLoadError, queryLoadReconnecting } from "@/lib/api/queryLoadStatus";
import type { UiTextKey } from "@/content/uiText/en";

const RESUMABLE_GAME_QUERY_KEY = ["resumable-game"] as const;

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
    async (difficulty: Difficulty) => {
      setActionError(null);
      dismissQueryError();
      try {
        const game = await createGame(difficulty);
        queryClient.setQueryData<Game | null>(RESUMABLE_GAME_QUERY_KEY, null);
        return game;
      } catch (createError) {
        if (isPlayLockedError(createError)) {
          return null;
        }
        setActionError(apiErrorMessageKey(createError));
        return null;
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
