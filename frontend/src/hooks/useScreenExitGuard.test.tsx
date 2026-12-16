// @vitest-environment jsdom

import { useReducer } from "react";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { abandonGame } from "@/api/games";
import type { Game } from "@/api/types";
import { initialScreenState, screenReducer, type ScreenState } from "@/hooks/screenState";
import { useActiveGameRef } from "@/hooks/useActiveGameRef";
import { useAnalysisSession } from "@/hooks/useAnalysisSession";
import { useAnalysisSolvedExit } from "@/hooks/useAnalysisSolvedExit";
import { useLessonSession } from "@/hooks/useLessonSession";
import { useScreenExitGuard } from "@/hooks/useScreenExitGuard";
import { DEFAULT_ASSISTS } from "@/lib/play/gameSettings";
import { deferred, gameFixture, gameReviewFixture } from "@/test/fixtures";

vi.mock("@/api/games", () => ({
  abandonGame: vi.fn(),
  createAnalysisGame: vi.fn(),
  createLessonGame: vi.fn(),
}));

const RETURN_REVIEW = gameReviewFixture(null);

function lessonScreen(game: Game = gameFixture({ is_lesson: true })): ScreenState {
  return screenReducer(initialScreenState, {
    type: "startLesson",
    game,
    assists: DEFAULT_ASSISTS,
    articleId: "naked_single",
  });
}

function analysisScreen(status: Game["status"]): ScreenState {
  return screenReducer(initialScreenState, {
    type: "startAnalysis",
    game: gameFixture({ is_analysis: true, status }),
    assists: DEFAULT_ASSISTS,
    review: RETURN_REVIEW,
  });
}

// The parts of usePlaySession that leave Play, sharing one guard as they do there.
function useExitHarness(initial: ScreenState, releasePlayLock: () => Promise<void>) {
  const [screen, dispatch] = useReducer(screenReducer, initial);
  const activeGameRef = useActiveGameRef(screen);
  const runScreenExit = useScreenExitGuard(screen.name);
  const shared = { dispatch, releasePlayLock, activeGameRef, runScreenExit };
  const analysis = useAnalysisSession({ ...shared, screen, ensurePlayLock: async () => true });
  const lesson = useLessonSession({ ...shared, acquirePlayLock: async () => true });
  // The solved message lives on the Play page, so leaving Play clears its timer.
  const solvedOnScreen =
    screen.name === "play" && screen.game.is_analysis && screen.game.status === "completed";
  useAnalysisSolvedExit(solvedOnScreen, analysis.onSolved);
  return { screen, dispatch, analysis, lesson };
}

async function settleExits() {
  await act(async () => {
    await new Promise((resolve) => window.setTimeout(resolve, 0));
  });
}

describe("useScreenExitGuard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(abandonGame).mockResolvedValue(gameFixture({ status: "abandoned" }));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("abandons a lesson once when back is tapped twice before the server answers", async () => {
    const release = deferred();
    const { result } = renderHook(() => useExitHarness(lessonScreen(), () => release.promise));

    act(() => result.current.lesson.back());
    act(() => result.current.lesson.back());
    release.resolve();
    await settleExits();

    expect(abandonGame).toHaveBeenCalledOnce();
    expect(result.current.screen).toEqual({
      name: "learn",
      articleId: "naked_single",
      openedFrom: { name: "home" },
    });
  });

  it("abandons an analysis once when back is tapped twice before the server answers", async () => {
    const release = deferred();
    const { result } = renderHook(() =>
      useExitHarness(analysisScreen("in_progress"), () => release.promise),
    );

    act(() => result.current.analysis.backToReview());
    act(() => result.current.analysis.backToReview());
    release.resolve();
    await settleExits();

    expect(abandonGame).toHaveBeenCalledOnce();
    expect(result.current.screen).toEqual({ name: "review", review: RETURN_REVIEW });
  });

  it("ignores the solved timer while back is already returning to the review", async () => {
    vi.useFakeTimers();
    const release = deferred();
    const releasePlayLock = vi.fn(() => release.promise);
    const { result } = renderHook(() =>
      useExitHarness(analysisScreen("completed"), releasePlayLock),
    );

    act(() => result.current.analysis.backToReview());
    act(() => vi.advanceTimersByTime(1500));
    vi.useRealTimers();
    release.resolve();
    await settleExits();

    expect(releasePlayLock).toHaveBeenCalledOnce();
    expect(result.current.screen).toEqual({ name: "review", review: RETURN_REVIEW });
  });

  it("lets the next game leave once the previous exit has landed", async () => {
    const { result } = renderHook(() => useExitHarness(lessonScreen(), async () => undefined));

    act(() => result.current.lesson.back());
    await settleExits();
    act(() =>
      result.current.dispatch({
        type: "startLesson",
        game: gameFixture({ id: "game-2", is_lesson: true }),
        assists: DEFAULT_ASSISTS,
        articleId: "naked_single",
      }),
    );
    act(() => result.current.lesson.back());
    await settleExits();

    expect(abandonGame).toHaveBeenCalledTimes(2);
    expect(result.current.screen.name).toBe("learn");
  });
});
