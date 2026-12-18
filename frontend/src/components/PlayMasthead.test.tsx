// @vitest-environment jsdom

import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PlayMasthead } from "@/components/PlayMasthead";
import type { PlayMode } from "@/lib/play/playMode";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

const SOLO: PlayMode = { kind: "solo" };

function renderMasthead(mode: PlayMode, isPartyGame: boolean, isPlaying = true) {
  return renderWithQueryClient(
    <PlayMasthead
      mode={mode}
      isPlaying={isPlaying}
      isPartyGame={isPartyGame}
      difficulty="medium"
      lobbyOpen={false}
      isPaused={false}
      lessonTechnique="naked_single"
      onToggleLobby={vi.fn()}
      onTogglePause={vi.fn()}
    />,
    "en",
  );
}

function slot(container: HTMLElement, className: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(`.${className}`);
  if (element === null) {
    throw new Error(`missing .${className}`);
  }
  return element;
}

describe("PlayMasthead", () => {
  it("puts the level on the left of a solo game and leaves the middle empty", () => {
    const { container } = renderMasthead(SOLO, false);

    const level = within(slot(container, "gazette-header-left")).getByRole("heading");
    expect(level).toHaveTextContent("Medium");
    expect(level).toHaveClass("gazette-header-label");
    expect(slot(container, "gazette-header-title")).toBeEmptyDOMElement();
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("moves the level to the middle while Lobby takes the left of a party game", () => {
    const { container } = renderMasthead(SOLO, true);

    expect(
      within(slot(container, "gazette-header-left")).getByRole("button", { name: "Lobby" }),
    ).toBeInTheDocument();
    expect(within(slot(container, "gazette-header-title")).getByRole("heading")).toHaveTextContent(
      "Medium",
    );
  });

  it("keeps the level on the left of a finished party game, which has no Lobby", () => {
    const { container } = renderMasthead(SOLO, true, false);

    expect(within(slot(container, "gazette-header-left")).getByRole("heading")).toHaveTextContent(
      "Medium",
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("keeps a lesson's technique as the title", () => {
    const lesson: PlayMode = {
      kind: "lesson",
      onBackToGuide: vi.fn(),
      onTryAnotherPuzzle: vi.fn(),
      practiceBusy: false,
      practiceError: null,
    };
    const { container } = renderMasthead(lesson, false);

    expect(slot(container, "gazette-header-title")).toHaveTextContent("Naked single");
    expect(slot(container, "gazette-header-left")).toBeEmptyDOMElement();
  });
});
