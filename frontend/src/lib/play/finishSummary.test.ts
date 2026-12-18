import { describe, expect, it } from "vitest";

import type { CompletionRecap } from "@/api/types";
import { finishComparison, finishStatus } from "@/lib/play/finishSummary";

type FinishedGame = Parameters<typeof finishStatus>[0];

function game(patch: Partial<FinishedGame>): FinishedGame {
  return { elapsed_seconds: 300, mistakes_count: 0, hints_count: 0, ...patch };
}

function recap(patch: Partial<CompletionRecap>): CompletionRecap {
  return {
    clean: true,
    previous_avg_clean_seconds: 300,
    previous_best_clean_seconds: 280,
    global_avg_clean_seconds: 360,
    rating_rank: 4,
    previous_rating_rank: 4,
    ...patch,
  };
}

const NOT_CLEAN = recap({ clean: false, rating_rank: null, previous_rating_rank: null });

describe("finishStatus for a win that is not clean", () => {
  it("names the mistakes, the hints, or both", () => {
    expect(finishStatus(game({ mistakes_count: 1 }), NOT_CLEAN)).toEqual({
      tone: "reason",
      key: "done.notRatedMistakes",
    });
    expect(finishStatus(game({ hints_count: 1 }), NOT_CLEAN)).toEqual({
      tone: "reason",
      key: "done.notRatedHints",
    });
    expect(finishStatus(game({ mistakes_count: 1, hints_count: 1 }), NOT_CLEAN)).toEqual({
      tone: "reason",
      key: "done.notRatedBoth",
    });
  });

  it("throws when the recap says not clean and the game has neither", () => {
    expect(() => finishStatus(game({}), NOT_CLEAN)).toThrow("no mistakes and no hints");
  });
});

describe("finishStatus for a clean win", () => {
  it("announces the first entry into the rating", () => {
    expect(finishStatus(game({}), recap({ rating_rank: 4, previous_rating_rank: null }))).toEqual({
      tone: "rating",
      key: "done.entered",
      params: { rank: 4 },
    });
  });

  it("announces a move up with the old place", () => {
    expect(finishStatus(game({}), recap({ rating_rank: 4, previous_rating_rank: 7 }))).toEqual({
      tone: "rating",
      key: "done.moved",
      params: { rank: 4, prev: 7 },
    });
  });

  it("says only the new place when the time is also a personal best", () => {
    const status = finishStatus(
      game({ elapsed_seconds: 250 }),
      recap({ rating_rank: 4, previous_rating_rank: 7, previous_best_clean_seconds: 300 }),
    );
    expect(status).toEqual({ tone: "rating", key: "done.moved", params: { rank: 4, prev: 7 } });
  });

  it("calls a faster time on the same place a personal best", () => {
    expect(
      finishStatus(game({ elapsed_seconds: 299 }), recap({ previous_best_clean_seconds: 300 })),
    ).toEqual({ tone: "rating", key: "done.personalBest" });
  });

  it("leaves the line empty for an equal or slower time on the same place", () => {
    expect(
      finishStatus(game({ elapsed_seconds: 300 }), recap({ previous_best_clean_seconds: 300 })),
    ).toBeNull();
    expect(
      finishStatus(game({ elapsed_seconds: 301 }), recap({ previous_best_clean_seconds: 300 })),
    ).toBeNull();
  });

  it("throws on a clean win without a place or with a worse place", () => {
    expect(() => finishStatus(game({}), recap({ rating_rank: null }))).toThrow(
      "without a rating rank",
    );
    expect(() =>
      finishStatus(game({}), recap({ rating_rank: 5, previous_rating_rank: 4 })),
    ).toThrow("from #4 to #5");
  });
});

describe("finishComparison", () => {
  it("compares with the player's average: faster, slower, or the scale alone", () => {
    const average = recap({ previous_avg_clean_seconds: 300 });
    expect(finishComparison(game({ elapsed_seconds: 299 }), average)).toEqual({
      kind: "scale",
      times: { thisGame: 299, yourAverage: 300, everyone: 360 },
      phrase: { key: "done.faster", params: { d: "0:01" } },
    });
    expect(finishComparison(game({ elapsed_seconds: 301 }), average)).toEqual({
      kind: "scale",
      times: { thisGame: 301, yourAverage: 300, everyone: 360 },
      phrase: { key: "done.slower", params: { d: "0:01" } },
    });
    expect(finishComparison(game({ elapsed_seconds: 300 }), average)).toEqual({
      kind: "scale",
      times: { thisGame: 300, yourAverage: 300, everyone: 360 },
      phrase: null,
    });
  });

  it("compares a win that is not clean with the clean average too", () => {
    const comparison = finishComparison(game({ elapsed_seconds: 445, mistakes_count: 2 }), {
      ...NOT_CLEAN,
      previous_avg_clean_seconds: 300,
    });
    expect(comparison).toMatchObject({
      kind: "scale",
      phrase: { key: "done.slower", params: { d: "2:25" } },
    });
  });

  it("says first clean win when there is no average, and nothing for a win that is not clean", () => {
    const noAverage = { previous_avg_clean_seconds: null, previous_best_clean_seconds: null };
    expect(finishComparison(game({}), recap(noAverage))).toEqual({
      kind: "line",
      key: "done.firstClean",
    });
    expect(finishComparison(game({ hints_count: 1 }), { ...NOT_CLEAN, ...noAverage })).toBeNull();
  });

  it("throws when the recap contradicts itself", () => {
    expect(() => finishComparison(game({}), recap({ global_avg_clean_seconds: null }))).toThrow(
      "no clean average",
    );
    expect(() => finishComparison(game({}), recap({ previous_best_clean_seconds: null }))).toThrow(
      "only one of",
    );
    expect(() =>
      finishComparison(
        game({}),
        recap({ previous_avg_clean_seconds: null, previous_best_clean_seconds: 280 }),
      ),
    ).toThrow("only one of");
  });
});
