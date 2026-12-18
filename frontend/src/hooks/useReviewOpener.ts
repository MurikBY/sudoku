import { useCallback, useState } from "react";

import type { GameReview } from "@/api/types";
import { apiErrorMessageKey } from "@/lib/api/apiError";
import type { UiTextKey } from "@/content/uiText/en";

type UseReviewOpenerArgs = {
  onOpenReview: (review: GameReview) => void;
  setError: (error: UiTextKey | null) => void;
};

export function useReviewOpener({ onOpenReview, setError }: UseReviewOpenerArgs) {
  const [reviewBusy, setReviewBusy] = useState(false);

  const openReview = useCallback(
    async (fetchReview: () => Promise<GameReview>) => {
      setReviewBusy(true);
      setError(null);
      try {
        onOpenReview(await fetchReview());
      } catch (loadError) {
        setError(apiErrorMessageKey(loadError));
      } finally {
        setReviewBusy(false);
      }
    },
    [onOpenReview, setError],
  );

  return { reviewBusy, openReview };
}
