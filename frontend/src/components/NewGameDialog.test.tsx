// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Game } from "@/api/types";
import { NewGameDialog } from "@/components/NewGameDialog";
import { flushArrowSync, installFakeBackButton } from "@/test/fakeTelegramBackButton";
import type { Language } from "@/lib/i18n/language";
import { gameFixture } from "@/test/fixtures";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

function renderDialog(resumableGame: Game | null, language: Language = "en") {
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
    language,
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

  it("names the unfinished game in one Belarusian sentence", async () => {
    installFakeBackButton();
    renderDialog(gameFixture({ difficulty: "medium", elapsed_seconds: 489 }), "be");

    expect(screen.getByRole("dialog", { name: "Новая гульня" })).toBeInTheDocument();
    expect(screen.getByText("Гульня (Сярэдні, 8:09) скончыцца.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Пачаць гульню" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Закрыць" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Лёгкі" })).toBeInTheDocument();
    await flushArrowSync();
  });
});
