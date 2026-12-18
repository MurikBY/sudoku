// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Game } from "@/api/types";
import { NewGameDialog } from "@/components/NewGameDialog";
import { flushArrowSync, installFakeBackButton } from "@/test/fakeTelegramBackButton";
import { gameFixture } from "@/test/fixtures";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

function renderDialog(resumableGame: Game | null) {
  return renderWithQueryClient(
    <NewGameDialog
      difficulty="easy"
      resumableGame={resumableGame}
      starting={false}
      error={null}
      onDifficultyChange={vi.fn()}
      onStart={vi.fn()}
      onClose={vi.fn()}
      onClearError={vi.fn()}
    />,
    "en",
  );
}

describe("NewGameDialog", () => {
  it("says nothing about an unfinished game when there is none", async () => {
    installFakeBackButton();
    renderDialog(null);

    expect(screen.getByRole("dialog", { name: "New Game" })).toBeInTheDocument();
    expect(screen.queryByText(/will end/)).not.toBeInTheDocument();
    await flushArrowSync();
  });

  it("names the unfinished game's difficulty and time", async () => {
    installFakeBackButton();
    renderDialog(gameFixture({ difficulty: "medium", elapsed_seconds: 489 }));

    expect(screen.getByText("Your Medium game (8:09) will end.")).toBeInTheDocument();
    await flushArrowSync();
  });
});
