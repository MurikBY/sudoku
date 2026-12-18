import { Fragment, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { fetchCleanBestRating } from "@/api/users";
import type { Difficulty, RatingDifficulty } from "@/api/types";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useTelegramBack } from "@/hooks/useTelegramBack";
import { formatOptionalElapsedSeconds } from "@/lib/format/formatElapsedSeconds";
import { queryInFlight, queryLoadError, queryLoadReconnecting } from "@/lib/api/queryLoadStatus";
import { useUiText } from "@/hooks/useUiText";
import { formatDisplayName } from "@/lib/format/displayName";
import { DIFFICULTY_LABEL_KEY } from "@/lib/format/gameLabelKeys";

const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];
const RATING_PREVIEW_LIMIT = 3;

type RatingPageProps = {
  onGoHome: () => void;
};

export function RatingPage({ onGoHome }: RatingPageProps) {
  const { t } = useUiText();
  useTelegramBack(onGoHome);
  return (
    <div className="gazette-home">
      <ScreenHeader title={t("rating.title")} />
      <RatingStatsBody />
    </div>
  );
}

function RatingDifficultyBlock({
  difficulty,
  level,
  expanded,
  onExpand,
}: {
  difficulty: Difficulty;
  level: RatingDifficulty;
  expanded: boolean;
  onExpand: () => void;
}) {
  const { language, t } = useUiText();
  const visibleEntries = expanded ? level.entries : level.entries.slice(0, RATING_PREVIEW_LIMIT);
  const canExpand = !expanded && level.entries.length > RATING_PREVIEW_LIMIT;

  return (
    <section className="gazette-stats-ledger-block">
      <span className="gazette-stats-rating-difficulty">{t(DIFFICULTY_LABEL_KEY[difficulty])}</span>
      <p className="gazette-stats-rating-average">
        {t("rating.summary", {
          s: level.games_started,
          w: level.games_completed,
          c: level.clean_wins,
          t: formatOptionalElapsedSeconds(level.avg_clean_seconds),
        })}
      </p>
      {level.entries.length === 0 ? (
        <p className="gazette-stats-rating-empty">{t("rating.empty")}</p>
      ) : (
        <>
          <ol className="gazette-stats-rating-list">
            {visibleEntries.map((entry) => (
              <li key={entry.user_id} className="gazette-stats-rating-row">
                <span className="gazette-stats-rating-rank">{entry.rank}</span>
                <span className="gazette-stats-rating-name">
                  <span className="gazette-stats-rating-nick">
                    {formatDisplayName(entry.display_name, language)}
                  </span>
                </span>
                <span className="gazette-stats-rating-time">
                  {formatOptionalElapsedSeconds(entry.best_time_seconds)}
                </span>
              </li>
            ))}
          </ol>
          {canExpand && (
            <button type="button" className="gazette-stats-rating-expand" onClick={onExpand}>
              {t("rating.expand")}
            </button>
          )}
        </>
      )}
    </section>
  );
}

function RatingStatsBody() {
  const { t } = useUiText();
  const ratingQuery = useQuery({
    queryKey: ["clean-best-rating"],
    queryFn: () => fetchCleanBestRating(),
  });
  const [expandedByDifficulty, setExpandedByDifficulty] = useState<Record<Difficulty, boolean>>({
    easy: false,
    medium: false,
    hard: false,
  });
  const leaderboard = ratingQuery.data ?? null;
  const loading = queryInFlight(ratingQuery);
  const error = queryLoadError(ratingQuery);
  const reconnecting = queryLoadReconnecting(ratingQuery);
  const showBoard = leaderboard !== null;

  return (
    <>
      {error && (
        <div className="px-4 pt-2">
          <ErrorBanner message={error} reconnecting={reconnecting} />
        </div>
      )}
      <div className="gazette-stats-ledger gazette-stats-ledger-rating">
        <div
          className={
            loading && showBoard
              ? "gazette-stats-rating-fill gazette-stats-ledger-refreshing"
              : "gazette-stats-rating-fill"
          }
        >
          <div className="gazette-stats-rating-intro">
            <p className="gazette-stats-rating-heading">
              <span className="gazette-stats-rating-sort gazette-stats-rating-sort-active">
                {t("rating.best")}
              </span>
              <span className="gazette-stats-rating-heading-core">{t("rating.cleanWins")}</span>
            </p>
          </div>
          {!showBoard && (
            <p className="py-10 text-center font-display text-lg italic text-muted-foreground">
              {t("rating.loading")}
            </p>
          )}
          {showBoard && leaderboard && (
            <>
              {DIFFICULTIES.map((difficulty) => (
                <Fragment key={difficulty}>
                  <div className="gazette-stats-ledger-rule" aria-hidden="true" />
                  <div className="gazette-stats-rating-gap" aria-hidden="true" />
                  <RatingDifficultyBlock
                    difficulty={difficulty}
                    level={leaderboard[difficulty]}
                    expanded={expandedByDifficulty[difficulty]}
                    onExpand={() =>
                      setExpandedByDifficulty((current) => ({
                        ...current,
                        [difficulty]: true,
                      }))
                    }
                  />
                  <div className="gazette-stats-rating-gap" aria-hidden="true" />
                </Fragment>
              ))}
              <div className="gazette-stats-ledger-rule" aria-hidden="true" />
              <div className="gazette-stats-rating-gap" aria-hidden="true" />
            </>
          )}
        </div>
      </div>
    </>
  );
}
