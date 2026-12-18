// @vitest-environment jsdom

import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { PartyResultPlayer, PartyResults } from "@/api/types";
import { PartyResultsDetail } from "@/components/PartyResultsDetail";
import type { Language } from "@/lib/i18n/language";
import { partyResultsFixture } from "@/test/fixtures";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

function player(patch: Partial<PartyResultPlayer>): PartyResultPlayer {
  return {
    user_id: 1,
    display_name: "anna",
    status: "completed",
    elapsed_seconds: 489,
    mistakes_count: 1,
    hints_count: 0,
    pencil_count: 12,
    share_code: "K7Q2MD",
    ...patch,
  };
}

function results(): PartyResults {
  return {
    ...partyResultsFixture("party-1"),
    difficulty: "medium",
    players: [
      player({ user_id: 1, display_name: "Player" }),
      player({ user_id: 2, display_name: "anna", status: "abandoned", share_code: null }),
    ],
  };
}

function renderDetail(language: Language) {
  return renderWithQueryClient(
    <PartyResultsDetail
      results={results()}
      loading={false}
      reviewBusy={false}
      onReviewPlayer={vi.fn()}
    />,
    language,
  );
}

describe("PartyResultsDetail", () => {
  it("prints short metric headings that a screen reader hears as whole words", () => {
    renderDetail("be");

    expect(screen.getByRole("columnheader", { name: "Памылкі" })).toHaveTextContent(/^Пам\.$/);
    expect(screen.getByRole("columnheader", { name: "Падказкі" })).toHaveTextContent(/^Падк\.$/);
    expect(screen.getByRole("columnheader", { name: "Пазнакі" })).toHaveTextContent(/^Пазн\.$/);
    expect(screen.getByRole("columnheader", { name: "Гулец" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Час" })).toBeInTheDocument();
  });

  it("keeps the whole words in English", () => {
    renderDetail("en");

    expect(screen.getByRole("columnheader", { name: "Mistakes" })).toHaveTextContent(/^Mistakes$/);
    expect(screen.getByRole("columnheader", { name: "Pencil" })).toHaveTextContent(/^Pencil$/);
  });

  it("names an anonymous player, a player who left, the level and the hint in Belarusian", () => {
    renderDetail("be");

    const rows = screen.getAllByRole("row");
    expect(within(rows[1]).getByRole("button", { name: "Гулец" })).toBeInTheDocument();
    expect(within(rows[2]).getByRole("rowheader", { name: "anna" })).toBeInTheDocument();
    expect(within(rows[2]).getByText("Пакінута")).toBeInTheDocument();
    expect(screen.getByText("Узровень: Сярэдні")).toBeInTheDocument();
    expect(
      screen.getByText("Націсніце імя гульца, каб адкрыць разбор гульні."),
    ).toBeInTheDocument();
  });
});
