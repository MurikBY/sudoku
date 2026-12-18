// @vitest-environment jsdom

import type { ReactNode } from "react";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchGameReview } from "@/api/games";
import type { CompletionRecap, Game } from "@/api/types";
import type { FinishSession } from "@/components/FinishActions";
import { FinishScreen } from "@/components/FinishScreen";
import { usePlaySessionNavigation } from "@/hooks/usePlaySessionNavigation";
import { useScreenExitGuard } from "@/hooks/useScreenExitGuard";
import { useTelegramBack } from "@/hooks/useTelegramBack";
import { apiErrorFromStatus } from "@/lib/api/apiError";
import { DEFAULT_ASSISTS } from "@/lib/play/gameSettings";
import type { Language } from "@/lib/i18n/language";
import { installFakeBackButton } from "@/test/fakeTelegramBackButton";
import { FakeResizeObserver } from "@/test/fakeResizeObserver";
import { deferred, gameFixture, gameReviewFixture } from "@/test/fixtures";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

vi.mock("@/api/games", () => ({ fetchGameReview: vi.fn(), abandonGame: vi.fn() }));

function recap(patch: Partial<CompletionRecap>): CompletionRecap {
  return {
    clean: true,
    previous_avg_clean_seconds: 520,
    previous_best_clean_seconds: 400,
    global_avg_clean_seconds: 925,
    rating_rank: 4,
    previous_rating_rank: 7,
    ...patch,
  };
}

function idleSession(home: Partial<FinishSession["home"]> = {}): FinishSession {
  return {
    home: {
      starting: false,
      actionError: null,
      clearActionError: vi.fn(),
      startNewWithDifficulty: vi.fn(),
      ...home,
    },
    openReview: vi.fn(),
    leaving: false,
  };
}

type FinishOptions = {
  session?: FinishSession;
  onOpenRating?: () => void;
  onOpenPartyResults?: (() => void) | null;
};

// PlayPage holds the back arrow under the finish screen and sends it Home.
function UnderPlayPageBack({ onHome, children }: { onHome: () => void; children: ReactNode }) {
  useTelegramBack(onHome);
  return children;
}

function finishScreen(game: Game, completion: CompletionRecap, options: FinishOptions) {
  return (
    <FinishScreen
      game={game}
      recap={completion}
      session={options.session ?? idleSession()}
      onOpenRating={options.onOpenRating ?? vi.fn()}
      onOpenPartyResults={options.onOpenPartyResults ?? null}
    />
  );
}

function renderFinish(
  game: Game,
  completion: CompletionRecap,
  language: Language,
  options: FinishOptions = {},
) {
  return renderWithQueryClient(finishScreen(game, completion, options), language);
}

const CLEAN_MEDIUM = gameFixture({
  difficulty: "medium",
  status: "completed",
  elapsed_seconds: 375,
  pencil_count: 38,
});

beforeEach(() => {
  vi.mocked(fetchGameReview).mockReset();
  installFakeBackButton();
  FakeResizeObserver.instances = [];
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  document.documentElement.style.fontSize = "16px";
});

// Mistakes and hints as number and word, then the pencil line.
function finishCounters(container: HTMLElement) {
  const stats = Array.from(container.querySelectorAll(".gazette-finish-stat")).map((stat) => [
    stat.querySelector(".gazette-finish-stat-count")?.textContent,
    stat.querySelector(".gazette-finish-stat-word")?.textContent,
  ]);
  return { stats, pencil: container.querySelector(".gazette-finish-pencil")?.textContent };
}

describe("FinishScreen result", () => {
  it("shows a clean win with a new place in Belarusian, without the old card", () => {
    const { container } = renderFinish(CLEAN_MEDIUM, recap({}), "be");

    expect(screen.getByRole("heading", { level: 1, name: "Пазл развязаны" })).toBeInTheDocument();
    const kicker = container.querySelector(".gazette-finish-kicker");
    expect(kicker).toHaveTextContent("Сярэдні · Чыстая перамога");
    expect(container.querySelector(".gazette-finish-time")?.textContent).toBe("6:15");
    expect(screen.getByText("Рэйтынг «Сярэдні»: #4 (было #7)")).toBeInTheDocument();
    expect(screen.getByText("На 2:25 хутчэй за ваш сярэдні")).toBeInTheDocument();
    expect(finishCounters(container)).toEqual({
      stats: [
        ["0", "памылкі"],
        ["0", "падказкі"],
      ],
      pencil: "пазнакі 38",
    });
    // Groups are kept apart by space alone: no rule above the scale or the counters.
    expect(container.querySelector("hr")).toBeNull();
    expect(screen.getByRole("button", { name: "Наступны пазл" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Разбор" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Рэйтынг" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Вынікі партыі" })).not.toBeInTheDocument();
    expect(screen.queryByText("Дапамога на дошцы")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Закрыць" })).not.toBeInTheDocument();
  });

  it("names both reasons of a win that is not clean in Ukrainian, with the level alone above", () => {
    const game = gameFixture({
      ...CLEAN_MEDIUM,
      mistakes_count: 12,
      hints_count: 14,
      pencil_count: 312,
    });
    const { container } = renderFinish(
      game,
      recap({ clean: false, rating_rank: null, previous_rating_rank: null }),
      "uk",
    );

    // The no-break space keeps «без рейтингу» on one line when the reason wraps.
    expect(container.querySelector(".gazette-finish-reason")?.textContent).toBe(
      "З помилками й підказками – без\u00a0рейтингу",
    );
    expect(container.querySelector(".gazette-finish-kicker")).toHaveTextContent(/^Середня$/);
    expect(screen.queryByText("Чиста перемога")).not.toBeInTheDocument();
    expect(finishCounters(container)).toEqual({
      stats: [
        ["12", "помилки"],
        ["14", "підказки"],
      ],
      pencil: "позначки 312",
    });
  });

  it("says first clean win instead of the scale, and the entry into the rating", () => {
    renderFinish(
      CLEAN_MEDIUM,
      recap({
        previous_avg_clean_seconds: null,
        previous_best_clean_seconds: null,
        previous_rating_rank: null,
      }),
      "en",
    );

    expect(screen.getByText("Entered Medium rating at #4")).toBeInTheDocument();
    expect(screen.getByText("First clean win on this level")).toBeInTheDocument();
    expect(screen.queryByText("This game")).not.toBeInTheDocument();
  });

  it("leaves out the comparison for a win that is not clean without a clean average", () => {
    const { container } = renderFinish(
      gameFixture({ ...CLEAN_MEDIUM, hints_count: 2 }),
      recap({
        clean: false,
        previous_avg_clean_seconds: null,
        previous_best_clean_seconds: null,
        rating_rank: null,
        previous_rating_rank: null,
      }),
      "en",
    );

    expect(container.querySelectorAll(".gazette-finish-group")).toHaveLength(3);
    expect(screen.queryByText("First clean win on this level")).not.toBeInTheDocument();
  });

  it("keeps the status line in place when the place and the record did not change", () => {
    const { container } = renderFinish(
      CLEAN_MEDIUM,
      recap({ rating_rank: 4, previous_rating_rank: 4, previous_best_clean_seconds: 375 }),
      "en",
    );

    expect(container.querySelector(".gazette-finish-status")).toBeEmptyDOMElement();
  });

  it("shrinks a time longer than 99:59 by five to its length", () => {
    const { container } = renderFinish(
      gameFixture({ ...CLEAN_MEDIUM, elapsed_seconds: 7530 }),
      recap({}),
      "en",
    );

    const time = container.querySelector<HTMLElement>(".gazette-finish-time");
    expect(time?.textContent).toBe("125:30");
    expect(time?.style.getPropertyValue("--finish-time-chars")).toBe("6");
  });
});

describe("FinishScreen scale", () => {
  it("reads each label with its time, in the order this game, your average, everyone", () => {
    const { container } = renderFinish(CLEAN_MEDIUM, recap({}), "en");

    const labels = Array.from(container.querySelectorAll(".gazette-finish-scale-label"));
    expect(labels.map((label) => label.textContent)).toEqual([
      "This game 6:15",
      "Your average 8:40",
      "Everyone 15:25",
    ]);
    expect(container.querySelector(".gazette-finish-scale-track")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });
});

describe("FinishScreen links", () => {
  it("opens Party results and Rating from a party game", async () => {
    const handlers = { onOpenRating: vi.fn(), onOpenPartyResults: vi.fn() };
    const { container } = renderFinish(CLEAN_MEDIUM, recap({}), "en", handlers);

    // Party results stands on a line of its own above the dotted Review · Rating row.
    const dotRow = container.querySelector(".gazette-finish-links-row");
    expect(dotRow).toHaveTextContent(/^Review· Rating$/);
    expect(dotRow).not.toContainElement(screen.getByRole("button", { name: "Party results" }));

    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Next puzzle",
      "Party results",
      "Review",
      "Rating",
    ]);

    await userEvent.click(screen.getByRole("button", { name: "Party results" }));
    await userEvent.click(screen.getByRole("button", { name: "Rating" }));

    expect(handlers.onOpenPartyResults).toHaveBeenCalledOnce();
    expect(handlers.onOpenRating).toHaveBeenCalledOnce();
  });
});

const HARD_PARTY = gameFixture({
  ...CLEAN_MEDIUM,
  id: "hard-party",
  difficulty: "hard",
  party_id: "p1",
});

function linkButtons() {
  return ["Party results", "Review", "Rating"].map((name) => screen.getByRole("button", { name }));
}

describe("FinishScreen Next puzzle", () => {
  it("starts a game of this game's level", async () => {
    const session = idleSession();
    renderFinish(HARD_PARTY, recap({}), "en", { session, onOpenPartyResults: vi.fn() });

    await userEvent.click(screen.getByRole("button", { name: "Next puzzle" }));

    expect(session.home.startNewWithDifficulty).toHaveBeenCalledExactlyOnceWith("hard");
  });

  it("locks the screen while the game is set up, and back does not go Home", () => {
    const back = installFakeBackButton();
    const onHome = vi.fn();
    const onOpenPartyResults = vi.fn();
    // The screen appears idle; the start begins later, as after a tap on Next puzzle.
    const screenWith = (session: FinishSession) => (
      <UnderPlayPageBack onHome={onHome}>
        {finishScreen(HARD_PARTY, recap({}), { session, onOpenPartyResults })}
      </UnderPlayPageBack>
    );
    const { rerender } = renderWithQueryClient(screenWith(idleSession()), "be");
    rerender(screenWith(idleSession({ starting: true })));

    expect(screen.getByRole("button", { name: "Ідзе набор…" })).toBeDisabled();
    for (const name of ["Вынікі партыі", "Разбор", "Рэйтынг"]) {
      expect(screen.getByRole("button", { name })).toBeDisabled();
    }
    act(() => back.tap());
    expect(onHome).not.toHaveBeenCalled();

    rerender(screenWith(idleSession()));
    act(() => back.tap());
    expect(onHome).toHaveBeenCalledOnce();
  });

  it("shows a failed start above the button, frees the button, and drops the error with the screen", () => {
    const session = idleSession();
    const { rerender, unmount, container } = renderFinish(CLEAN_MEDIUM, recap({}), "en", {
      session,
    });
    // An error left from earlier is dropped when the screen appears.
    expect(session.home.clearActionError).toHaveBeenCalledOnce();

    const failed = { ...session, home: { ...session.home, actionError: "err.pool" as const } };
    rerender(finishScreen(CLEAN_MEDIUM, recap({}), { session: failed }));

    const banner = screen.getByText(
      "No puzzles are ready for this difficulty. Try again in a couple of minutes.",
    );
    const next = screen.getByRole("button", { name: "Next puzzle" });
    expect(next).toBeEnabled();
    expect(banner.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.querySelectorAll(".gazette-finish-error")).toHaveLength(1);

    unmount();
    expect(session.home.clearActionError).toHaveBeenCalledTimes(2);
  });

  it("clears the start error after five seconds, as the New Game window does", () => {
    vi.useFakeTimers();
    try {
      const session = idleSession({ actionError: "err.offline" });
      renderFinish(CLEAN_MEDIUM, recap({}), "en", { session });
      expect(screen.getByText("No connection.")).toBeInTheDocument();

      act(() => vi.advanceTimersByTime(5000));
      expect(session.home.clearActionError).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("FinishScreen Review", () => {
  it("loads this game's review and leaves for it", async () => {
    const review = gameReviewFixture("p1");
    vi.mocked(fetchGameReview).mockResolvedValue(review);
    const session = idleSession();
    renderFinish(HARD_PARTY, recap({}), "en", { session, onOpenPartyResults: vi.fn() });

    await userEvent.click(screen.getByRole("button", { name: "Review" }));

    expect(fetchGameReview).toHaveBeenCalledExactlyOnceWith("hard-party");
    expect(session.openReview).toHaveBeenCalledExactlyOnceWith(review);
  });

  it("locks the screen while the review loads, keeping the link's text", async () => {
    const loading = deferred<ReturnType<typeof gameReviewFixture>>();
    vi.mocked(fetchGameReview).mockReturnValue(loading.promise);
    renderFinish(HARD_PARTY, recap({}), "en", { onOpenPartyResults: vi.fn() });

    await userEvent.click(screen.getByRole("button", { name: "Review" }));

    expect(screen.getByRole("button", { name: "Next puzzle" })).toBeDisabled();
    linkButtons().forEach((link) => expect(link).toBeDisabled());
    await act(async () => loading.resolve(gameReviewFixture("p1")));
  });

  it("stays on the screen with the reason when the review does not load", async () => {
    vi.mocked(fetchGameReview).mockRejectedValue(apiErrorFromStatus(404));
    const session = idleSession();
    renderFinish(CLEAN_MEDIUM, recap({}), "en", { session });

    await userEvent.click(screen.getByRole("button", { name: "Review" }));

    expect(await screen.findByText("That item no longer exists.")).toBeInTheDocument();
    expect(session.openReview).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Next puzzle" })).toBeEnabled();
  });
});

// The finish screen with the real leaves under it, as AppScreens wires them, and PlayPage's back
// arrow; only the request that lets the play lock go is held by the test.
function FinishWithLeaves({
  releasePlayLock,
  dispatch,
  session,
}: {
  releasePlayLock: () => Promise<void>;
  dispatch: () => void;
  session: FinishSession;
}) {
  const navigation = usePlaySessionNavigation({
    screen: {
      name: "play",
      game: HARD_PARTY,
      assists: DEFAULT_ASSISTS,
      paused: false,
      analysisReturnReview: null,
      lessonReturn: null,
    },
    dispatch,
    activeGameRef: { current: HARD_PARTY },
    releasePlayLock,
    refreshResumable: async () => null,
    loadStats: () => undefined,
    runScreenExit: useScreenExitGuard("play"),
  });
  useTelegramBack(navigation.leave.home);
  return finishScreen(HARD_PARTY, recap({}), {
    session: {
      ...session,
      openReview: navigation.leave.review,
      leaving: navigation.leave.inProgress,
    },
    onOpenRating: navigation.leave.rating,
    onOpenPartyResults: vi.fn(),
  });
}

describe("FinishScreen leaving", () => {
  it.each(["Review", "Rating", "back"] as const)(
    "keeps Next puzzle and the links disabled after %s until the next screen opens",
    async (leave) => {
      const back = installFakeBackButton();
      vi.mocked(fetchGameReview).mockResolvedValue(gameReviewFixture("p1"));
      const release = deferred();
      const releasePlayLock = vi.fn(() => release.promise);
      const dispatch = vi.fn();
      const session = idleSession();
      renderWithQueryClient(
        <FinishWithLeaves
          releasePlayLock={releasePlayLock}
          dispatch={dispatch}
          session={session}
        />,
        "en",
      );

      if (leave === "back") {
        act(() => back.tap());
      } else {
        await userEvent.click(screen.getByRole("button", { name: leave }));
      }
      await waitFor(() => expect(releasePlayLock).toHaveBeenCalledOnce());

      const next = screen.getByRole("button", { name: "Next puzzle" });
      expect(next).toBeDisabled();
      linkButtons().forEach((link) => expect(link).toBeDisabled());
      await userEvent.click(next);
      act(() => back.tap());
      expect(session.home.startNewWithDifficulty).not.toHaveBeenCalled();

      await act(async () => release.resolve());
      expect(dispatch).toHaveBeenCalledOnce();
    },
  );
});
