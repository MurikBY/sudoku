import type { CSSProperties } from "react";

import type { CompletionRecap, Game } from "@/api/types";
import { FinishActions, type FinishSession } from "@/components/FinishActions";
import { FinishTimeScale } from "@/components/FinishTimeScale";
import { useUiText, type UiTextTranslate } from "@/hooks/useUiText";
import { formatElapsedSeconds } from "@/lib/format/formatElapsedSeconds";
import { cn } from "@/lib/classNames";
import { DIFFICULTY_LABEL_KEY } from "@/lib/format/gameLabelKeys";
import {
  finishComparison,
  finishStatus,
  type FinishComparison,
  type FinishStatus,
} from "@/lib/play/finishSummary";

// The time keeps its size up to 99:59; a longer one shrinks by 5 / its length to stay on a line.
const TIME_FULL_SIZE_CHARS = 5;

type FinishScreenProps = {
  game: Game;
  recap: CompletionRecap;
  session: FinishSession;
  onOpenRating: () => void;
  onOpenPartyResults: (() => void) | null;
};

function timeStyle(formattedTime: string): CSSProperties {
  const chars = Math.max(TIME_FULL_SIZE_CHARS, formattedTime.length);
  return { "--finish-time-chars": chars } as CSSProperties;
}

function ratingNews(
  status: Extract<FinishStatus, { tone: "rating" }>,
  level: string,
  t: UiTextTranslate,
): string {
  switch (status.key) {
    case "done.entered":
    case "done.moved":
      return t(status.key, { ...status.params, level });
    case "done.personalBest":
      return t(status.key);
  }
}

// The line keeps its height when empty, so the time stands at the same place in every state.
function FinishStatusLine({ status, level }: { status: FinishStatus | null; level: string }) {
  const { t } = useUiText();
  if (status === null) {
    return <p className="gazette-finish-status" />;
  }
  if (status.tone === "reason") {
    return <p className="gazette-finish-status gazette-finish-reason">{t(status.key)}</p>;
  }
  return (
    <p className="gazette-finish-status">
      <span className="gazette-finish-news">{ratingNews(status, level, t)}</span>
    </p>
  );
}

function FinishResult({ game, recap }: { game: Game; recap: CompletionRecap }) {
  const { t } = useUiText();
  const level = t(DIFFICULTY_LABEL_KEY[game.difficulty]);
  const time = formatElapsedSeconds(game.elapsed_seconds);
  return (
    <section className="gazette-finish-group">
      <p className="gazette-finish-kicker">
        {level}
        {recap.clean && (
          <>
            {" · "}
            <strong className="gazette-finish-clean">{t("done.clean")}</strong>
          </>
        )}
      </p>
      <h1 className="gazette-finish-title">{t("done.title")}</h1>
      <p className="gazette-finish-time" style={timeStyle(time)}>
        {time}
      </p>
      <FinishStatusLine status={finishStatus(game, recap)} level={level} />
    </section>
  );
}

function FinishComparisonGroup({ comparison }: { comparison: FinishComparison }) {
  const { t } = useUiText();
  return (
    <section className="gazette-finish-group">
      {comparison.kind === "line" ? (
        <p className="gazette-finish-phrase">{t(comparison.key)}</p>
      ) : (
        <>
          <FinishTimeScale times={comparison.times} />
          {comparison.phrase !== null && (
            <p className="gazette-finish-phrase">
              {t(comparison.phrase.key, comparison.phrase.params)}
            </p>
          )}
        </>
      )}
    </section>
  );
}

function FinishStat({ word, count }: { word: string; count: number }) {
  return (
    <p className="gazette-finish-stat">
      <b className="gazette-finish-stat-count">{count}</b>
      <span className="gazette-finish-stat-word">{word}</span>
    </p>
  );
}

// Mistakes and hints decide whether the win is rated, so they stand large; pencil marks do not.
function FinishCounters({ game }: { game: Game }) {
  const { t } = useUiText();
  return (
    <section className="gazette-finish-group">
      <div className="gazette-finish-stats">
        <FinishStat word={t("play.mistakes")} count={game.mistakes_count} />
        <FinishStat word={t("play.hints")} count={game.hints_count} />
      </div>
      <p className="gazette-finish-pencil">
        {t("review.pencil")} <b className="gazette-finish-pencil-count">{game.pencil_count}</b>
      </p>
    </section>
  );
}

// The free height goes to these in equal parts; the ones between groups keep a minimum.
function FinishSpace({ between = false }: { between?: boolean }) {
  return (
    <div
      className={cn("gazette-finish-space", between && "gazette-finish-space-between")}
      aria-hidden="true"
    />
  );
}

// Solo and party games end here: the result, the comparison, the counters, then where to go.
export function FinishScreen({
  game,
  recap,
  session,
  onOpenRating,
  onOpenPartyResults,
}: FinishScreenProps) {
  const comparison = finishComparison(game, recap);
  return (
    <div className="gazette-play-complete">
      <div className="gazette-finish">
        <FinishSpace />
        <FinishResult game={game} recap={recap} />
        {comparison !== null && (
          <>
            <FinishSpace between />
            <FinishComparisonGroup comparison={comparison} />
          </>
        )}
        <FinishSpace between />
        <FinishCounters game={game} />
        <FinishSpace between />
        <FinishActions
          game={game}
          session={session}
          onOpenRating={onOpenRating}
          onOpenPartyResults={onOpenPartyResults}
        />
        <FinishSpace />
      </div>
    </div>
  );
}
