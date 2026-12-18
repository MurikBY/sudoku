// @vitest-environment jsdom

import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Party, PartyMember } from "@/api/types";
import { PartyLobbyModal } from "@/components/PartyLobbyModal";
import type { PlaySessionLobby } from "@/hooks/playSessionTypes";
import { flushArrowSync, installFakeBackButton } from "@/test/fakeTelegramBackButton";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

function member(userId: number, displayName: string, isHost: boolean): PartyMember {
  return {
    user_id: userId,
    display_name: displayName,
    is_host: isHost,
    joined_at: "2026-12-17T10:00:00Z",
  };
}

function hostLobby(members: PartyMember[]): PlaySessionLobby {
  const party: Party = {
    id: "party-1",
    code: "ABCDEF",
    host_user_id: 1,
    difficulty: "medium",
    status: "waiting",
    assists: {
      pencil: false,
      highlight_peers: false,
      highlight_same_digit: false,
      mistake_feedback: false,
      dim_completed_digits: false,
      unit_complete_animation: false,
      auto_clear_notes: false,
      sticky_digit: false,
    },
    created_at: "2026-12-17T10:00:00Z",
    members,
  };
  return {
    open: true,
    phase: "host",
    party,
    members,
    joinCode: "",
    joinedOk: true,
    busy: false,
    error: null,
    onDifficultyChange: vi.fn(),
    onJoinCodeChange: vi.fn(),
    onChooseJoin: vi.fn(),
    onCreate: vi.fn(),
    onJoin: vi.fn(),
    onStart: vi.fn(),
    onLeave: vi.fn(),
    onClose: vi.fn(),
    onDismissClosed: vi.fn(),
    onClearError: vi.fn(),
    onRetryCheck: vi.fn(),
  };
}

describe("PartyLobbyModal", () => {
  it("names an anonymous host by the dictionary word, not the server's English stand-in", async () => {
    installFakeBackButton();
    renderWithQueryClient(
      <PartyLobbyModal lobby={hostLobby([member(1, "Player", true), member(2, "anna", false)])} />,
      "be",
    );

    const dialog = screen.getByRole("dialog", { name: "Гульня з сябрамі" });
    expect(within(dialog).getByText("Гулец (хост)")).toBeInTheDocument();
    expect(within(dialog).getByText("anna")).toBeInTheDocument();
    expect(within(dialog).queryByText(/Player/)).not.toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Скасаваць лобі" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Пачаць гульню" })).toBeEnabled();
    await flushArrowSync();
  });

  it("keeps a real nickname as it is", async () => {
    installFakeBackButton();
    renderWithQueryClient(
      <PartyLobbyModal lobby={hostLobby([member(1, "murik", true), member(2, "Player", false)])} />,
      "uk",
    );

    expect(screen.getByText("murik (хост)")).toBeInTheDocument();
    expect(screen.getByText("Гравець")).toBeInTheDocument();
    await flushArrowSync();
  });
});
