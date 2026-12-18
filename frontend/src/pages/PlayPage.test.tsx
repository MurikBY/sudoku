// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Game } from "@/api/types";
import { DEFAULT_ASSISTS } from "@/lib/play/gameSettings";
import type { PlayMode } from "@/lib/play/playMode";
import { PlayPage } from "@/pages/PlayPage";
import { installFakeBackButton } from "@/test/fakeTelegramBackButton";
import { FakeResizeObserver } from "@/test/fakeResizeObserver";
import { gameFixture } from "@/test/fixtures";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

const SOLVED_GRID = "1".repeat(81);

const COMPLETED = {
  difficulty: "medium",
  status: "completed",
  puzzle: SOLVED_GRID,
  current_grid: SOLVED_GRID,
  elapsed_seconds: 375,
} satisfies Partial<Game>;

function renderPlayPage(game: Game, mode: PlayMode) {
  return renderWithQueryClient(
    <PlayPage
      initialGame={game}
      assists={DEFAULT_ASSISTS}
      isPaused={false}
      onResume={vi.fn()}
      onTogglePause={vi.fn()}
      onLeaveToHome={vi.fn()}
      onOpenRating={vi.fn()}
      onOpenPartyResults={vi.fn()}
      finishSession={{
        home: {
          starting: false,
          actionError: null,
          clearActionError: vi.fn(),
          startNewWithDifficulty: vi.fn(),
        },
        openReview: vi.fn(),
        leaving: false,
      }}
      mode={mode}
    />,
    "en",
  );
}

beforeEach(() => {
  installFakeBackButton();
  FakeResizeObserver.instances = [];
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  document.documentElement.style.fontSize = "16px";
});

describe("PlayPage header after the last digit", () => {
  it("drops the game header on the finish screen: the level is in its subtitle", () => {
    const game = gameFixture({
      ...COMPLETED,
      completion: {
        clean: true,
        previous_avg_clean_seconds: null,
        previous_best_clean_seconds: null,
        global_avg_clean_seconds: 500,
        rating_rank: 1,
        previous_rating_rank: null,
      },
    });
    const { container } = renderPlayPage(game, { kind: "solo" });

    expect(screen.getByRole("heading", { level: 1, name: "Puzzle solved" })).toBeInTheDocument();
    expect(container.querySelector(".gazette-header")).toBeNull();
    expect(container.querySelector(".gazette-play")).toHaveClass("gazette-play-finish");
  });

  it("keeps the header of a solved lesson", () => {
    const game = gameFixture({
      ...COMPLETED,
      is_lesson: true,
      lesson_technique: "naked_single",
      lesson_objective_met: false,
      lesson_has_practice: false,
    });
    const { container } = renderPlayPage(game, {
      kind: "lesson",
      onBackToGuide: vi.fn(),
      onTryAnotherPuzzle: vi.fn(),
      practiceBusy: false,
      practiceError: null,
    });

    expect(container.querySelector(".gazette-header")).not.toBeNull();
    expect(container.querySelector(".gazette-play")).not.toHaveClass("gazette-play-finish");
  });

  it("keeps the header of a solved analysis", () => {
    const game = gameFixture({ ...COMPLETED, is_analysis: true });
    const { container } = renderPlayPage(game, {
      kind: "analysis",
      solverDisplayName: "@solver",
      onSolved: vi.fn(),
      onBackToReview: vi.fn(),
    });

    expect(screen.getByText("Solved!")).toBeInTheDocument();
    expect(container.querySelector(".gazette-header")).not.toBeNull();
    expect(container.querySelector(".gazette-play")).not.toHaveClass("gazette-play-finish");
  });
});
