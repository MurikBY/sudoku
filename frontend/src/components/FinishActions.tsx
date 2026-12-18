import { useCallback, useEffectEvent, useLayoutEffect, useState } from "react";

import { fetchGameReview } from "@/api/games";
import type { Game, GameReview } from "@/api/types";
import { ErrorBanner } from "@/components/ErrorBanner";
import { FinishDotRow } from "@/components/FinishDotRow";
import type { UiTextKey } from "@/content/uiText/en";
import type { PlaySessionHome } from "@/hooks/playSessionTypes";
import { useReviewOpener } from "@/hooks/useReviewOpener";
import { useTelegramBack } from "@/hooks/useTelegramBack";
import { useUiText } from "@/hooks/useUiText";

export type FinishSession = {
  home: Pick<
    PlaySessionHome,
    "starting" | "actionError" | "clearActionError" | "startNewWithDifficulty"
  >;
  openReview: (review: GameReview) => void;
  // A tap has left the screen (Review loaded, Rating, back) and the next one is not open yet.
  leaving: boolean;
};

type FinishActionsProps = {
  game: Game;
  session: FinishSession;
  onOpenRating: () => void;
  onOpenPartyResults: (() => void) | null;
};

function ignoreBack() {}

type ErrorLine = { message: UiTextKey; clear: () => void };

// One line above the button. Next puzzle clears the review error and Review the start error,
// so both are set only when a lock check fails while a review error shows: the review one wins.
function errorLine(
  reviewError: UiTextKey | null,
  clearReviewError: () => void,
  home: FinishSession["home"],
): ErrorLine | null {
  if (reviewError !== null) {
    return { message: reviewError, clear: clearReviewError };
  }
  if (home.actionError !== null) {
    return { message: home.actionError, clear: home.clearActionError };
  }
  return null;
}

// The start error is shared with the New Game window: one left from earlier, such as a lock
// check during the game, is dropped when this screen appears, and it goes with the screen.
function useStartErrorOfThisScreen(clearActionError: () => void) {
  const clearStartError = useEffectEvent(() => clearActionError());
  useLayoutEffect(() => {
    clearStartError();
    return () => clearStartError();
  }, []);
}

type FinishLinksProps = Pick<FinishActionsProps, "onOpenRating" | "onOpenPartyResults"> & {
  disabled: boolean;
  onOpenReview: () => void;
};

// Party results takes a line of its own: three links at this size do not fit one line.
function FinishLinks({
  disabled,
  onOpenReview,
  onOpenRating,
  onOpenPartyResults,
}: FinishLinksProps) {
  const { t } = useUiText();
  const link = (label: string, onClick: () => void) => (
    <button type="button" className="gazette-finish-link" disabled={disabled} onClick={onClick}>
      {label}
    </button>
  );
  return (
    <div className="gazette-finish-links">
      {onOpenPartyResults !== null && <div>{link(t("done.party"), onOpenPartyResults)}</div>}
      <FinishDotRow
        className="gazette-finish-links-row"
        items={[link(t("done.review"), onOpenReview), link(t("done.rating"), onOpenRating)]}
      />
    </div>
  );
}

// Next puzzle starts a solo game of this game's level; Review opens this game's review.
// While either request runs, or the screen is being left, nothing can be tapped and back does
// nothing.
export function FinishActions({
  game,
  session,
  onOpenRating,
  onOpenPartyResults,
}: FinishActionsProps) {
  const { t } = useUiText();
  const { home } = session;
  const [reviewError, setReviewError] = useState<UiTextKey | null>(null);
  const { reviewBusy, openReview } = useReviewOpener({
    onOpenReview: session.openReview,
    setError: setReviewError,
  });
  const clearReviewError = useCallback(() => setReviewError(null), []);
  const busy = home.starting || reviewBusy || session.leaving;
  useStartErrorOfThisScreen(home.clearActionError);
  useTelegramBack(busy ? ignoreBack : null);

  const startNextPuzzle = () => {
    setReviewError(null);
    home.startNewWithDifficulty(game.difficulty);
  };
  const openGameReview = () => {
    home.clearActionError();
    void openReview(() => fetchGameReview(game.id));
  };
  const error = errorLine(reviewError, clearReviewError, home);
  return (
    <section className="gazette-finish-group">
      {error !== null && (
        <div className="gazette-finish-error">
          <ErrorBanner message={error.message} onAutoClear={error.clear} />
        </div>
      )}
      <button
        type="button"
        className="home-play-button gazette-finish-next"
        disabled={busy}
        onClick={startNextPuzzle}
      >
        {home.starting ? t("newgame.starting") : t("done.next")}
      </button>
      <FinishLinks
        disabled={busy}
        onOpenReview={openGameReview}
        onOpenRating={onOpenRating}
        onOpenPartyResults={onOpenPartyResults}
      />
    </section>
  );
}
