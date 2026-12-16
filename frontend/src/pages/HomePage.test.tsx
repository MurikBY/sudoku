// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchLessonProgress } from "@/api/games";
import { PartyLobbyModal } from "@/components/PartyLobbyModal";
import type { PlaySessionHome, PlaySessionLobby } from "@/hooks/playSessionTypes";
import { HomePage } from "@/pages/HomePage";
import { flushArrowSync, installFakeBackButton } from "@/test/fakeTelegramBackButton";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

vi.mock("@/api/games", () => ({ fetchLessonProgress: vi.fn() }));

function idleHome(): PlaySessionHome {
  return {
    playLocked: false,
    loading: false,
    creating: false,
    error: null,
    reconnecting: false,
    hasResumableGame: false,
    clearError: vi.fn(),
    startNew: vi.fn(),
    continueGame: vi.fn(),
    playWithFriends: vi.fn(),
    refreshResumable: vi.fn(),
  };
}

describe("HomePage", () => {
  beforeEach(() => {
    vi.mocked(fetchLessonProgress).mockReturnValue(new Promise(() => {}));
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
    );
    await flushArrowSync();

    expect(arrow.button.show).not.toHaveBeenCalled();
  });
});
