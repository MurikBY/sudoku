// @vitest-environment jsdom

import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createGame, fetchResumableGame } from "@/api/games";
import type { Game } from "@/api/types";
import { useHomeGames } from "@/hooks/useHomeGames";
import type { PlayLockAttempt } from "@/hooks/usePlayLock";
import { usePlayLock } from "@/hooks/usePlayLock";
import { usePlayLockGate } from "@/hooks/usePlayLockGate";
import { usePlaySessionHome } from "@/hooks/usePlaySessionHome";
import { ApiError, apiErrorFromStatus } from "@/lib/api/apiError";
import { DEFAULT_ASSISTS } from "@/lib/play/gameSettings";
import { deferred, gameFixture } from "@/test/fixtures";

vi.mock("@/api/games", () => ({ createGame: vi.fn(), fetchResumableGame: vi.fn() }));
vi.mock("@/hooks/usePlayLock", () => ({ usePlayLock: vi.fn() }));
vi.mock("@/api/playLock", () => ({ fetchPlayLockStatus: vi.fn() }));

function queryWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

// The Home session as the app builds it, with Settings on Easy and the play lock faked.
function renderHomeSession(lock: PlayLockAttempt = "acquired") {
  const lockGate = {
    ensurePlayLock: vi.fn(async () => lock),
    reportLockConflict: vi.fn(),
    releasePlayLock: vi.fn(async () => undefined),
    refreshForeignPlayLock: vi.fn(async () => undefined),
  };
  const dispatch = vi.fn();
  const hook = renderHook(
    () =>
      usePlaySessionHome({
        homeGames: useHomeGames(),
        dispatch,
        difficulty: "easy",
        assists: DEFAULT_ASSISTS,
        loadStats: vi.fn(),
        playLockedByOther: false,
        playWithFriends: async () => undefined,
        ...lockGate,
      }),
    { wrapper: queryWrapper() },
  );
  return { ...hook, dispatch, lockGate };
}

// The Home session with the real lock gate, as usePlaySession wires it; only the lock request
// itself is faked, and it fails with the given error.
function renderWithFailingLock(lockError: unknown) {
  vi.mocked(usePlayLock).mockReturnValue({
    acquire: vi.fn(async () => Promise.reject(lockError)),
    release: vi.fn(async () => undefined),
  });
  return renderHook(
    () => {
      const homeGames = useHomeGames();
      const lockGate = usePlayLockGate({ onError: homeGames.setError });
      return usePlaySessionHome({
        homeGames,
        dispatch: vi.fn(),
        difficulty: "easy",
        assists: DEFAULT_ASSISTS,
        loadStats: vi.fn(),
        playLockedByOther: lockGate.playLockedByOther,
        playWithFriends: async () => undefined,
        ensurePlayLock: lockGate.ensurePlayLock,
        reportLockConflict: lockGate.reportLockConflict,
        releasePlayLock: lockGate.releasePlayLock,
        refreshForeignPlayLock: lockGate.refreshForeignPlayLock,
      });
    },
    { wrapper: queryWrapper() },
  );
}

async function startHard(result: { current: ReturnType<typeof usePlaySessionHome> }) {
  await act(async () => result.current.startNewWithDifficulty("hard"));
}

beforeEach(() => {
  vi.mocked(createGame).mockReset();
  vi.mocked(fetchResumableGame).mockResolvedValue(null);
});

describe("usePlaySessionHome start with a level", () => {
  it("creates a game of the given level, while New Game keeps the Settings level", async () => {
    const hard = gameFixture({ id: "hard", difficulty: "hard" });
    vi.mocked(createGame).mockResolvedValue(hard);
    const { result, dispatch } = renderHomeSession();

    await startHard(result);
    expect(createGame).toHaveBeenLastCalledWith("hard");
    expect(dispatch).toHaveBeenCalledWith({
      type: "startPlay",
      game: hard,
      assists: DEFAULT_ASSISTS,
    });

    await act(async () => result.current.startNew());
    expect(createGame).toHaveBeenLastCalledWith("easy");
  });

  it("is starting from the lock check until the create call answers", async () => {
    const created = deferred<Game>();
    vi.mocked(createGame).mockReturnValue(created.promise);
    const { result } = renderHomeSession();

    act(() => result.current.startNewWithDifficulty("hard"));
    expect(result.current.starting).toBe(true);
    await waitFor(() => expect(createGame).toHaveBeenCalledOnce());

    await act(async () => created.resolve(gameFixture({ difficulty: "hard" })));
    expect(result.current.starting).toBe(false);
  });

  it.each([
    [apiErrorFromStatus(503, "pool_empty"), "err.pool"],
    [apiErrorFromStatus(429), "err.rate"],
    [new ApiError("network", null), "err.offline"],
    [apiErrorFromStatus(500), "err.server"],
  ])("names a failed create, %s, and frees the button", async (error, key) => {
    vi.mocked(createGame).mockRejectedValue(error);
    const { result, dispatch } = renderHomeSession();

    await startHard(result);

    expect(result.current.actionError).toBe(key);
    expect(result.current.starting).toBe(false);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it("hands a create refused for the play lock to the lock conflict", async () => {
    vi.mocked(createGame).mockRejectedValue(apiErrorFromStatus(409, "play_locked"));
    const { result, dispatch, lockGate } = renderHomeSession();

    await startHard(result);

    expect(lockGate.releasePlayLock).toHaveBeenCalledOnce();
    expect(lockGate.reportLockConflict).toHaveBeenCalledOnce();
    expect(result.current.actionError).toBeNull();
    expect(dispatch).not.toHaveBeenCalled();
  });

  it("does not create a game when another device holds the lock", async () => {
    const { result, lockGate } = renderHomeSession("conflict");

    await startHard(result);

    expect(lockGate.reportLockConflict).toHaveBeenCalledOnce();
    expect(createGame).not.toHaveBeenCalled();
  });

  it.each([
    [new ApiError("network", null), "err.offline"],
    [apiErrorFromStatus(500), "err.server"],
  ])(
    "names a failed lock check, %s, as a failed create would, without a create call",
    async (error, key) => {
      const { result } = renderWithFailingLock(error);

      await startHard(result);

      expect(result.current.actionError).toBe(key);
      expect(result.current.starting).toBe(false);
      expect(createGame).not.toHaveBeenCalled();
    },
  );
});
