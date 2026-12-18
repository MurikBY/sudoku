import type { CompletionRecap, Game } from "@/api/types";
import type { FinishSession } from "@/components/FinishActions";
import { FinishScreen } from "@/components/FinishScreen";
import type { PlayMode } from "@/lib/play/playMode";
import { useUiText } from "@/hooks/useUiText";

type PlayCompletionProps = {
  game: Game;
  mode: PlayMode;
  isCompleted: boolean;
  showFinish: boolean;
  showAnalysisSolved: boolean;
  lessonKeepSolving: boolean;
  finishSession: FinishSession;
  onOpenRating: () => void;
  onOpenPartyResults: (partyId: string) => void;
};

function requireCompletionRecap(recap: CompletionRecap | null): CompletionRecap {
  if (recap === null) {
    throw new Error("completed game missing completion recap");
  }
  return recap;
}

function partyResultsOpener(
  partyId: string | null,
  onOpenPartyResults: (partyId: string) => void,
): (() => void) | null {
  if (partyId === null) {
    return null;
  }
  return () => onOpenPartyResults(partyId);
}

export function PlayCompletion({
  game,
  mode,
  isCompleted,
  showFinish,
  showAnalysisSolved,
  lessonKeepSolving,
  finishSession,
  onOpenRating,
  onOpenPartyResults,
}: PlayCompletionProps) {
  const { t } = useUiText();
  return (
    <>
      {isCompleted && mode.kind === "analysis" && showAnalysisSolved && (
        <div className="gazette-play-complete">
          <div className="gazette-play-complete-inner">
            <p className="font-display text-3xl font-bold italic text-primary">
              {t("play.solved")}
            </p>
          </div>
        </div>
      )}

      {isCompleted && mode.kind === "lesson" && lessonKeepSolving && (
        <div className="gazette-play-complete">
          <div className="gazette-play-complete-inner">
            <p className="font-display text-3xl font-bold italic text-primary">
              {t("play.solved")}
            </p>
            <div className="gazette-guide-practice">
              <button
                type="button"
                className="gazette-review-action-btn gazette-review-action-btn-primary"
                onClick={mode.onBackToGuide}
              >
                {t("play.backLearning")}
              </button>
            </div>
          </div>
        </div>
      )}

      {showFinish && (
        <FinishScreen
          game={game}
          recap={requireCompletionRecap(game.completion ?? null)}
          session={finishSession}
          onOpenRating={onOpenRating}
          onOpenPartyResults={partyResultsOpener(game.party_id ?? null, onOpenPartyResults)}
        />
      )}
    </>
  );
}
