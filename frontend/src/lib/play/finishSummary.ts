import type { CompletionRecap, Game } from "@/api/types";
import { formatElapsedSeconds } from "@/lib/format/formatElapsedSeconds";

type FinishedGame = Pick<Game, "elapsed_seconds" | "mistakes_count" | "hints_count">;

type NotRatedKey = "done.notRatedMistakes" | "done.notRatedHints" | "done.notRatedBoth";

// The line under the time: the rating news of a clean win, or why the win is not rated.
// The level of done.entered and done.moved is the game's own, so it is not repeated here.
export type FinishStatus =
  | { tone: "rating"; key: "done.entered"; params: { rank: number } }
  | { tone: "rating"; key: "done.moved"; params: { rank: number; prev: number } }
  | { tone: "rating"; key: "done.personalBest" }
  | { tone: "reason"; key: NotRatedKey };

type FinishScaleTimes = {
  thisGame: number;
  yourAverage: number;
  everyone: number;
};

type AveragePhrase = { key: "done.faster" | "done.slower"; params: { d: string } };

export type FinishComparison =
  | { kind: "scale"; times: FinishScaleTimes; phrase: AveragePhrase | null }
  | { kind: "line"; key: "done.firstClean" };

// null: the status line stays empty, its height still taken.
export function finishStatus(game: FinishedGame, recap: CompletionRecap): FinishStatus | null {
  if (!recap.clean) {
    return { tone: "reason", key: notRatedKey(game) };
  }
  return cleanWinStatus(game, recap);
}

function notRatedKey(game: FinishedGame): NotRatedKey {
  const withMistakes = game.mistakes_count > 0;
  const withHints = game.hints_count > 0;
  if (withMistakes && withHints) {
    return "done.notRatedBoth";
  }
  if (withMistakes) {
    return "done.notRatedMistakes";
  }
  if (withHints) {
    return "done.notRatedHints";
  }
  throw new Error("recap says the win is not clean, but the game has no mistakes and no hints");
}

// A place changes only with a new best time, so a new place already says the record.
function cleanWinStatus(game: FinishedGame, recap: CompletionRecap): FinishStatus | null {
  const rank = recap.rating_rank;
  if (rank === null) {
    throw new Error("clean win without a rating rank");
  }
  const previousRank = recap.previous_rating_rank;
  if (previousRank === null) {
    return { tone: "rating", key: "done.entered", params: { rank } };
  }
  if (rank > previousRank) {
    throw new Error(`clean win moved the player down from #${previousRank} to #${rank}`);
  }
  if (rank < previousRank) {
    return { tone: "rating", key: "done.moved", params: { rank, prev: previousRank } };
  }
  if (game.elapsed_seconds < requirePreviousBest(recap)) {
    return { tone: "rating", key: "done.personalBest" };
  }
  return null;
}

function requirePreviousBest(recap: CompletionRecap): number {
  const previousBest = recap.previous_best_clean_seconds;
  if (previousBest === null) {
    throw new Error("previous rating rank without a previous best time");
  }
  return previousBest;
}

// null: no comparison group, the player has no clean win on this level to compare with.
export function finishComparison(
  game: FinishedGame,
  recap: CompletionRecap,
): FinishComparison | null {
  const yourAverage = recap.previous_avg_clean_seconds;
  if ((yourAverage === null) !== (recap.previous_best_clean_seconds === null)) {
    throw new Error("recap has only one of the previous clean average and best");
  }
  if (yourAverage === null) {
    return recap.clean ? { kind: "line", key: "done.firstClean" } : null;
  }
  const everyone = recap.global_avg_clean_seconds;
  if (everyone === null) {
    throw new Error("player has previous clean wins, but the level has no clean average");
  }
  return {
    kind: "scale",
    times: { thisGame: game.elapsed_seconds, yourAverage, everyone },
    phrase: averagePhrase(yourAverage - game.elapsed_seconds),
  };
}

function averagePhrase(secondsUnderAverage: number): AveragePhrase | null {
  if (secondsUnderAverage === 0) {
    return null;
  }
  return {
    key: secondsUnderAverage > 0 ? "done.faster" : "done.slower",
    params: { d: formatElapsedSeconds(Math.abs(secondsUnderAverage)) },
  };
}
