import { X } from "lucide-react";

import type { CompletionRecap, Difficulty } from "@/api/types";
import { AssistsDetailGroups } from "@/components/AssistsDetailGroups";
import { LabeledMetric } from "@/components/LabeledMetric";
import { formatOptionalElapsedSeconds } from "@/lib/format/formatElapsedSeconds";
import type { GameAssists } from "@/lib/play/gameSettings";
import { useUiText, type UiTextTranslate } from "@/hooks/useUiText";
import { DIFFICULTY_LABEL_KEY } from "@/lib/format/gameLabelKeys";

type CompletionCardProps = {
  difficulty: Difficulty;
  formattedElapsed: string;
  mistakesCount: number;
  hintsCount: number;
  pencilCount: number;
  completion: CompletionRecap;
  assists: GameAssists;
  onClose: () => void;
  onOpenRating: () => void;
  onPartyResults?: () => void;
};

export function CompletionCard({
  difficulty,
  formattedElapsed,
  mistakesCount,
  hintsCount,
  pencilCount,
  completion,
  assists,
  onClose,
  onOpenRating,
  onPartyResults,
}: CompletionCardProps) {
  const { t } = useUiText();
  const difficultyLabel = t(DIFFICULTY_LABEL_KEY[difficulty]);
  const ratingMove = ratingMoveCopy(difficultyLabel, completion, t);

  return (
    <article className="completion-card completion-card-enter space-y-5 border border-[color-mix(in_srgb,var(--rule)_40%,transparent)] px-5 py-6 text-center">
      <button
        type="button"
        className="completion-card-close"
        aria-label={t("common.close")}
        onClick={onClose}
      >
        <X className="size-4" strokeWidth={1.75} />
      </button>
      <header className="space-y-1">
        {ratingMove !== null && (
          <p className="font-display text-base font-semibold italic tracking-tight text-primary">
            {ratingMove}
          </p>
        )}
        <h2 className="font-display text-(length:--type-title) font-bold italic tracking-tight text-primary">
          {t("done.title")}
        </h2>
        <hr className="gazette-rule-double mx-auto mt-3 w-24" />
        <p className="pt-2 text-sm text-muted-foreground">
          {t("common.diffLine", { level: difficultyLabel })}
        </p>
        <p className="text-sm text-muted-foreground">
          {completion.clean ? t("done.clean") : t("done.notClean")}
        </p>
      </header>

      <div className="mx-auto flex max-w-xs justify-center gap-6 font-mono text-sm">
        <LabeledMetric layout="stacked" label={t("metric.time")} value={formattedElapsed} />
        <LabeledMetric layout="stacked" label={t("metric.mistakes")} value={mistakesCount} />
        <LabeledMetric layout="stacked" label={t("metric.hints")} value={hintsCount} />
        <LabeledMetric layout="stacked" label={t("metric.pencil")} value={pencilCount} />
      </div>

      <CleanAverages completion={completion} />

      <div className="mx-auto w-full max-w-sm">
        <AssistsDetailGroups assists={assists} />
      </div>

      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          className="font-mono text-(length:--type-small) font-semibold uppercase tracking-[0.1em] text-muted-foreground transition-colors hover:text-primary"
          onClick={onOpenRating}
        >
          {t("done.rating")}
        </button>
        {onPartyResults && (
          <button
            type="button"
            className="font-mono text-(length:--type-small) font-semibold uppercase tracking-[0.1em] text-muted-foreground transition-colors hover:text-primary"
            onClick={onPartyResults}
          >
            {t("done.party")}
          </button>
        )}
      </div>
    </article>
  );
}

function CleanAverages({ completion }: { completion: CompletionRecap }) {
  const { t } = useUiText();
  return (
    <div className="mx-auto space-y-1 font-mono text-(length:--type-label) uppercase tracking-[0.14em] text-muted-foreground">
      <p>
        {t("done.yourAvg", {
          t: formatOptionalElapsedSeconds(completion.previous_avg_clean_seconds),
        })}
      </p>
      <p>
        {t("done.allAvg", { t: formatOptionalElapsedSeconds(completion.global_avg_clean_seconds) })}
      </p>
    </div>
  );
}

// null: the game did not change the player's place in the rating.
function ratingMoveCopy(
  difficultyLabel: string,
  recap: CompletionRecap,
  t: UiTextTranslate,
): string | null {
  if (recap.rating_rank === null || recap.rating_rank === recap.previous_rating_rank) {
    return null;
  }
  if (recap.previous_rating_rank === null) {
    return t("done.entered", { level: difficultyLabel, rank: recap.rating_rank });
  }
  return t("done.moved", {
    level: difficultyLabel,
    rank: recap.rating_rank,
    prev: recap.previous_rating_rank,
  });
}
