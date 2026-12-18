// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Game } from "@/api/types";
import { usePlaySessionNavigation } from "@/hooks/usePlaySessionNavigation";
import { useScreenExitGuard } from "@/hooks/useScreenExitGuard";
import { DEFAULT_ASSISTS } from "@/lib/play/gameSettings";
import { deferred, gameFixture, gameReviewFixture } from "@/test/fixtures";

vi.mock("@/api/games", () => ({ abandonGame: vi.fn() }));

const FINISHED = gameFixture({ status: "completed" });

function renderNavigation(releasePlayLock: () => Promise<void>) {
  const dispatch = vi.fn();
  const hook = renderHook(() =>
    usePlaySessionNavigation({
      screen: {
        name: "play",
        game: FINISHED,
        assists: DEFAULT_ASSISTS,
        paused: false,
        analysisReturnReview: null,
        lessonReturn: null,
      },
      dispatch,
      activeGameRef: { current: FINISHED as Game | null },
      releasePlayLock,
      refreshResumable: vi.fn(async () => null),
      loadStats: vi.fn(),
      runScreenExit: useScreenExitGuard("play"),
    }),
  );
  return { ...hook, dispatch };
}

describe("usePlaySessionNavigation leave.review", () => {
  it("lets the play lock go before Review opens", async () => {
    const release = deferred();
    const releasePlayLock = vi.fn(() => release.promise);
    const { result, dispatch } = renderNavigation(releasePlayLock);
    const review = gameReviewFixture(null);

    act(() => result.current.leave.review(review));
    expect(releasePlayLock).toHaveBeenCalledOnce();
    expect(dispatch).not.toHaveBeenCalled();

    await act(async () => release.resolve());
    expect(dispatch).toHaveBeenCalledExactlyOnceWith({ type: "openReview", review });
  });

  it("ignores a second leave while the first one waits for the server", async () => {
    const release = deferred();
    const { result, dispatch } = renderNavigation(vi.fn(() => release.promise));
    const review = gameReviewFixture(null);

    act(() => result.current.leave.review(review));
    act(() => result.current.leave.home());
    await act(async () => release.resolve());

    expect(dispatch).toHaveBeenCalledExactlyOnceWith({ type: "openReview", review });
  });
});

describe("usePlaySessionNavigation leave.inProgress", () => {
  it.each(["review", "rating", "home"] as const)(
    "is in progress from a leave to %s until the next screen is dispatched",
    async (to) => {
      const release = deferred();
      const { result, dispatch } = renderNavigation(vi.fn(() => release.promise));
      expect(result.current.leave.inProgress).toBe(false);

      act(() => {
        if (to === "review") {
          result.current.leave.review(gameReviewFixture(null));
        } else {
          result.current.leave[to]();
        }
      });
      expect(result.current.leave.inProgress).toBe(true);

      await act(async () => release.resolve());
      expect(dispatch).toHaveBeenCalledOnce();
      expect(result.current.leave.inProgress).toBe(false);
    },
  );
});
