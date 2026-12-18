import type { CSSProperties } from "react";

import type { CompletionRecap, Game } from "@/api/types";
import { FinishDotRow } from "@/components/FinishDotRow";
import { FinishTimeScale } from "@/components/FinishTimeScale";
import { useUiText, type UiTextTranslate } from "@/hooks/useUiText";
import { formatElapsedSeconds } from "@/lib/format/formatElapsedSeconds";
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
      <hr className="gazette-rule-double gazette-finish-rule" />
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

function FinishCounters({ game }: { game: Game }) {
  const { t } = useUiText();
  const counters = [
    [t("play.mistakes"), game.mistakes_count],
    [t("play.hints"), game.hints_count],
    [t("review.pencil"), game.pencil_count],
  ] as const;
  return (
    <section className="gazette-finish-group">
      <hr className="gazette-rule gazette-finish-rule" />
      <FinishDotRow
        className="gazette-finish-counters"
        items={counters.map(([word, count]) => (
          <>
            {word} <b className="gazette-finish-count">{count}</b>
          </>
        ))}
      />
    </section>
  );
}

function FinishLinks({
  onOpenRating,
  onOpenPartyResults,
}: Omit<FinishScreenProps, "game" | "recap">) {
  const { t } = useUiText();
  const links: [string, () => void][] = [];
  if (onOpenPartyResults !== null) {
    links.push([t("done.party"), onOpenPartyResults]);
  }
  links.push([t("done.rating"), onOpenRating]);
  return (
    <section className="gazette-finish-group">
      <FinishDotRow
        className="gazette-finish-links"
        items={links.map(([label, onClick]) => (
          <button type="button" className="gazette-finish-link" onClick={onClick}>
            {label}
          </button>
        ))}
      />
    </section>
  );
}

// Solo and party games end here: the result, the comparison, the counters, then where to go.
export function FinishScreen({ game, recap, onOpenRating, onOpenPartyResults }: FinishScreenProps) {
  const comparison = finishComparison(game, recap);
  return (
    <div className="gazette-play-complete">
      <div className="gazette-finish">
        <FinishResult game={game} recap={recap} />
        {comparison !== null && <FinishComparisonGroup comparison={comparison} />}
        <FinishCounters game={game} />
        <FinishLinks onOpenRating={onOpenRating} onOpenPartyResults={onOpenPartyResults} />
      </div>
    </div>
  );
}
