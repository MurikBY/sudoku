import type { GameReview } from "@/api/types";
import {
  PlayFromHere,
  ReplayControls,
  ReviewMeta,
  ReviewShareActions,
} from "@/components/GameReviewSections";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SudokuGrid } from "@/components/SudokuGrid";
import { useReviewReplay } from "@/hooks/useReviewReplay";
import { useReviewShare } from "@/hooks/useReviewShare";
import { useTelegramBack } from "@/hooks/useTelegramBack";
import { useUiText } from "@/hooks/useUiText";
import { formatByNickname } from "@/lib/format/formatByNickname";
import type { UiTextKey } from "@/content/uiText/en";

type GameReviewPageProps = {
  review: GameReview;
  onBack: () => void;
  onOpenParty?: (partyId: string) => void;
  onPlayFromHere: (shareCode: string, eventIndex: number) => void;
  playFromHereBusy?: boolean;
  playFromHereError?: UiTextKey | null;
};

export function GameReviewPage({
  review,
  onBack,
  onOpenParty,
  onPlayFromHere,
  playFromHereBusy = false,
  playFromHereError = null,
}: GameReviewPageProps) {
  const { language } = useUiText();
  const replay = useReviewReplay(review);
  const share = useReviewShare(review, replay.currentGrid, replay.notes);
  useTelegramBack(onBack);

  return (
    <div className="gazette-review">
      <ScreenHeader title="Game Review" />

      <div className="gazette-review-body">
        <div className="gazette-review-meta-by">
          <span>{formatByNickname(review.display_name, language)}</span>
        </div>
        <ReviewMeta review={review} onOpenParty={onOpenParty} />
        <ReviewShareActions shareCode={review.share_code} share={share} />
        <div className="gazette-review-board">
          <SudokuGrid
            puzzle={review.puzzle}
            currentGrid={replay.currentGrid}
            notes={replay.notes}
            selectedIndex={null}
            onSelectCell={() => {}}
            highlightPeers={false}
            highlightSameDigit={false}
            wrongDigitIndices={replay.reviewWrongDigitIndices}
            flashedCellIndices={replay.flashedCellIndices}
          />
        </div>
      </div>

      <footer className="gazette-review-footer">
        {replay.scrubDisabled ? (
          <p className="gazette-review-replay-note">Replay unavailable for older games</p>
        ) : (
          <ReplayControls replay={replay} />
        )}
        {review.replay_available && replay.maxCursor > 0 && (
          <span className="gazette-review-cursor">
            Step {replay.cursor}/{replay.maxCursor}
          </span>
        )}
        <PlayFromHere
          available={review.play_from_here_available}
          busy={playFromHereBusy}
          error={playFromHereError}
          onPlay={() => onPlayFromHere(review.share_code, replay.cursor)}
        />
      </footer>
    </div>
  );
}
