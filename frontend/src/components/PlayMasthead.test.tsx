// @vitest-environment jsdom

import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PlayMasthead } from "@/components/PlayMasthead";
import type { PlayMode } from "@/lib/play/playMode";
import type { Language } from "@/lib/i18n/language";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

const SOLO: PlayMode = { kind: "solo" };

function renderMasthead(
  mode: PlayMode,
  isPartyGame: boolean,
  isPlaying = true,
  language: Language = "en",
) {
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
    language,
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

  it("puts Lobby, a dot and the level on the left of a party game and leaves the middle empty", () => {
    const { container } = renderMasthead(SOLO, true);

    const left = slot(container, "gazette-header-left");
    expect(left).toHaveTextContent("Lobby·Medium");
    expect(within(left).getByRole("button")).toHaveTextContent(/^Lobby$/);
    expect(within(left).getByRole("heading")).toHaveTextContent("Medium");
    expect(slot(container, "gazette-header-title")).toBeEmptyDOMElement();
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("sets the party header the same way in Belarusian", () => {
    const { container } = renderMasthead(SOLO, true, true, "be");

    const left = slot(container, "gazette-header-left");
    expect(within(left).getByRole("button", { name: "Лобі" })).toBeInTheDocument();
    expect(within(left).getByRole("heading")).toHaveTextContent("Сярэдні");
    expect(slot(container, "gazette-header-title")).toBeEmptyDOMElement();
    expect(screen.getByRole("button", { name: "Паўза" })).toBeInTheDocument();
  });

  it("names the analysis screen in the interface language", () => {
    const analysis: PlayMode = {
      kind: "analysis",
      solverDisplayName: "anna",
      onSolved: vi.fn(),
      onBackToReview: vi.fn(),
    };
    const { container } = renderMasthead(analysis, false, true, "uk");

    expect(slot(container, "gazette-header-title")).toHaveTextContent("Режим аналізу");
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
