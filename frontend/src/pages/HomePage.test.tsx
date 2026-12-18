// @vitest-environment jsdom

import { useState, type Dispatch } from "react";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createGame, fetchLessonProgress, fetchResumableGame } from "@/api/games";
import type { Game } from "@/api/types";
import { PartyLobbyModal } from "@/components/PartyLobbyModal";
import type { PlaySessionHome, PlaySessionLobby } from "@/hooks/playSessionTypes";
import type { ScreenAction } from "@/hooks/screenState";
import { useHomeGames } from "@/hooks/useHomeGames";
import { usePlaySessionHome } from "@/hooks/usePlaySessionHome";
import { apiErrorFromStatus } from "@/lib/api/apiError";
import { DEFAULT_ASSISTS } from "@/lib/play/gameSettings";
import { HomePage } from "@/pages/HomePage";
import { flushArrowSync, installFakeBackButton } from "@/test/fakeTelegramBackButton";
import { deferred, gameFixture } from "@/test/fixtures";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

vi.mock("@/api/games", () => ({
  createGame: vi.fn(),
  fetchLessonProgress: vi.fn(),
  fetchResumableGame: vi.fn(),
}));

// The server explains in English; the screen names the error by its kind instead.
const POOL_EMPTY_SERVER_MESSAGE =
  "No puzzles ready for this difficulty. Try again in a couple of minutes.";
const NO_PUZZLES = "No puzzles are ready for this difficulty. Try again in a couple of minutes.";

type HarnessProps = {
  playLockedByOther: boolean;
  dispatch: Dispatch<ScreenAction>;
  acquireLock?: () => Promise<boolean>;
  refreshForeignPlayLock?: () => Promise<void>;
};

// The real Home session with the play lock and the screen reducer faked.
function HomeWithSession({
  playLockedByOther,
  dispatch,
  acquireLock,
  refreshForeignPlayLock,
}: HarnessProps) {
  const homeGames = useHomeGames();
  const home = usePlaySessionHome({
    homeGames,
    dispatch,
    difficulty: "medium",
    assists: DEFAULT_ASSISTS,
    loadStats: () => undefined,
    playLockedByOther,
    playLockIsHeld: acquireLock ?? (async () => !playLockedByOther),
    releasePlayLock: async () => undefined,
    refreshForeignPlayLock: refreshForeignPlayLock ?? (async () => undefined),
    playWithFriends: async () => undefined,
  });
  return (
    <HomePage
      difficulty="medium"
      home={home}
      onDifficultyChange={() => undefined}
      onOpenResults={() => undefined}
      onOpenRating={() => undefined}
      onOpenSettings={() => undefined}
      onOpenLearn={() => undefined}
      onOpenGuide={() => undefined}
    />
  );
}

// Another device takes the game between this device's lock and its create call.
function HomeLosingTheGameOnCreate({ dispatch }: { dispatch: Dispatch<ScreenAction> }) {
  const [locked, setLocked] = useState(false);
  return (
    <HomeWithSession
      playLockedByOther={locked}
      dispatch={dispatch}
      refreshForeignPlayLock={async () => setLocked(true)}
    />
  );
}

async function openNewGame() {
  const row = screen.getByRole("button", { name: "Start New Game" });
  await waitFor(() => expect(row).toBeEnabled());
  fireEvent.click(row);
  return screen.getByRole("dialog", { name: "New Game" });
}

function idleHome(): PlaySessionHome {
  return {
    playLocked: false,
    loading: false,
    starting: false,
    error: null,
    actionError: null,
    reconnecting: false,
    resumableGame: null,
    clearError: vi.fn(),
    clearActionError: vi.fn(),
    startNew: vi.fn(),
    continueGame: vi.fn(),
    playWithFriends: vi.fn(),
    refreshResumable: vi.fn(),
  };
}

describe("HomePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchLessonProgress).mockReturnValue(new Promise(() => {}));
    vi.mocked(fetchResumableGame).mockResolvedValue(null);
  });

  it("hides an arrow left from the previous load and does not show it on Home", async () => {
    const arrow = installFakeBackButton();
    expect(arrow.button.hide).toHaveBeenCalledOnce();

    renderWithQueryClient(
      <>
        <HomePage
          difficulty="easy"
          home={idleHome()}
          onDifficultyChange={vi.fn()}
          onOpenResults={vi.fn()}
          onOpenRating={vi.fn()}
          onOpenSettings={vi.fn()}
          onOpenLearn={vi.fn()}
          onOpenGuide={vi.fn()}
        />
        <PartyLobbyModal lobby={{ open: false } as PlaySessionLobby} />
      </>,
      "en",
    );
    await flushArrowSync();

    expect(arrow.button.show).not.toHaveBeenCalled();
  });

  it("keeps the window open with the reason when no puzzle is ready", async () => {
    installFakeBackButton();
    vi.mocked(createGame).mockRejectedValue(
      apiErrorFromStatus(503, "pool_empty", POOL_EMPTY_SERVER_MESSAGE),
    );
    const dispatch = vi.fn();
    renderWithQueryClient(<HomeWithSession playLockedByOther={false} dispatch={dispatch} />, "en");

    const dialog = await openNewGame();
    fireEvent.click(screen.getByRole("button", { name: "Start game" }));

    expect(await screen.findByText(NO_PUZZLES)).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
    expect(dispatch).not.toHaveBeenCalled();
    await flushArrowSync();
  });

  it("closes the window when another device takes the game, and keeps it shut after", async () => {
    installFakeBackButton();
    const dispatch = vi.fn();
    const view = renderWithQueryClient(
      <HomeWithSession playLockedByOther={false} dispatch={dispatch} />,
      "en",
    );
    await openNewGame();

    view.rerender(<HomeWithSession playLockedByOther dispatch={dispatch} />);
    expect(screen.queryByRole("dialog", { name: "New Game" })).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Another device is playing");

    view.rerender(<HomeWithSession playLockedByOther={false} dispatch={dispatch} />);
    expect(screen.queryByRole("dialog", { name: "New Game" })).not.toBeInTheDocument();
    await flushArrowSync();
  });

  it("ignores back, the close button and a tap outside while the game is set up", async () => {
    const arrow = installFakeBackButton();
    const lock = deferred<boolean>();
    const creation = deferred<Game>();
    vi.mocked(createGame).mockReturnValue(creation.promise);
    const dispatch = vi.fn();
    renderWithQueryClient(
      <HomeWithSession
        playLockedByOther={false}
        dispatch={dispatch}
        acquireLock={() => lock.promise}
      />,
      "en",
    );

    const dialog = await openNewGame();
    fireEvent.click(screen.getByRole("button", { name: "Start game" }));
    expect(await screen.findByRole("button", { name: "Setting the type…" })).toBeDisabled();
    act(() => arrow.tap());
    expect(screen.getByRole("dialog", { name: "New Game" })).toBeInTheDocument();

    await act(async () => lock.resolve(true));
    act(() => arrow.tap());
    expect(screen.getByRole("button", { name: "Close" })).toBeDisabled();
    fireEvent.click(dialog.parentElement!);
    expect(screen.getByRole("dialog", { name: "New Game" })).toBeInTheDocument();

    await act(async () => creation.resolve(gameFixture({ difficulty: "medium" })));
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: "startPlay" }));
    await flushArrowSync();
  });

  it("takes the window's error away with the window when another device closes it", async () => {
    installFakeBackButton();
    vi.mocked(createGame).mockRejectedValue(
      apiErrorFromStatus(503, "pool_empty", POOL_EMPTY_SERVER_MESSAGE),
    );
    const dispatch = vi.fn();
    const view = renderWithQueryClient(
      <HomeWithSession playLockedByOther={false} dispatch={dispatch} />,
      "en",
    );
    await openNewGame();
    fireEvent.click(screen.getByRole("button", { name: "Start game" }));
    expect(await screen.findByText(NO_PUZZLES)).toBeInTheDocument();

    view.rerender(<HomeWithSession playLockedByOther dispatch={dispatch} />);

    expect(screen.queryByRole("dialog", { name: "New Game" })).not.toBeInTheDocument();
    expect(screen.queryByText(NO_PUZZLES)).not.toBeInTheDocument();
    await flushArrowSync();
  });

  it("closes the window at once when the game is taken during the create call", async () => {
    installFakeBackButton();
    vi.mocked(createGame).mockRejectedValue(
      apiErrorFromStatus(409, "play_locked", "Another device is playing on this account."),
    );
    renderWithQueryClient(<HomeLosingTheGameOnCreate dispatch={vi.fn()} />, "en");

    await openNewGame();
    fireEvent.click(screen.getByRole("button", { name: "Start game" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "New Game" })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Another device is playing");
    await flushArrowSync();
  });
});
