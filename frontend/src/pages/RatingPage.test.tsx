// @vitest-environment jsdom

import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { fetchCleanBestRating } from "@/api/users";
import type { RatingDifficulty } from "@/api/types";
import { RatingPage } from "@/pages/RatingPage";
import { flushArrowSync, installFakeBackButton } from "@/test/fakeTelegramBackButton";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

vi.mock("@/api/users", () => ({ fetchCleanBestRating: vi.fn() }));

function entry(rank: number, displayName: string) {
  return {
    best_time_seconds: 200 + rank,
    clean_games: 3,
    display_name: displayName,
    rank,
    user_id: rank,
  };
}

function level(entries: ReturnType<typeof entry>[]): RatingDifficulty {
  return {
    avg_clean_seconds: 312,
    clean_wins: 2,
    entries,
    games_completed: 4,
    games_started: 5,
  };
}

describe("RatingPage", () => {
  it("prints the heading, each level's summary, the players and Expand in Belarusian", async () => {
    installFakeBackButton();
    vi.mocked(fetchCleanBestRating).mockResolvedValue({
      easy: level([entry(1, "Player"), entry(2, "anna"), entry(3, "olga"), entry(4, "ivan")]),
      medium: level([]),
      hard: level([entry(1, "anna")]),
    });
    renderWithQueryClient(<RatingPage onGoHome={vi.fn()} />, "be");

    expect(screen.getByRole("heading", { name: "Рэйтынг" })).toBeInTheDocument();
    expect(screen.getByText("Загружаем рэйтынг…")).toBeInTheDocument();
    expect(await screen.findByText("Лёгкі")).toBeInTheDocument();
    expect(screen.getByText("Лепшыя")).toBeInTheDocument();
    expect(screen.getByText("чыстыя перамогі")).toBeInTheDocument();
    expect(screen.getAllByText("гульні 5 · перамогі 4 · чыстыя 2 · сяр. 5:12")).toHaveLength(3);
    const easyList = screen.getAllByRole("list")[0];
    expect(within(easyList).getByText("Гулец")).toBeInTheDocument();
    expect(within(easyList).queryByText("Player")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Разгарнуць" })).toBeInTheDocument();
    expect(screen.getByText("Чыстых фінішаў пакуль няма.")).toBeInTheDocument();
    await flushArrowSync();
  });

  it("keeps the English summary sentence whole", async () => {
    installFakeBackButton();
    vi.mocked(fetchCleanBestRating).mockResolvedValue({
      easy: level([]),
      medium: level([]),
      hard: level([]),
    });
    renderWithQueryClient(<RatingPage onGoHome={vi.fn()} />, "en");

    expect(
      await screen.findAllByText("5 started · 4 wins · 2 clean wins · avg = 5:12"),
    ).toHaveLength(3);
    expect(screen.getAllByText("No clean finishes yet.")).toHaveLength(3);
    await flushArrowSync();
  });

  it("prints the short Ukrainian summary", async () => {
    installFakeBackButton();
    vi.mocked(fetchCleanBestRating).mockResolvedValue({
      easy: level([]),
      medium: level([]),
      hard: level([]),
    });
    renderWithQueryClient(<RatingPage onGoHome={vi.fn()} />, "uk");

    expect(await screen.findAllByText("ігор 5 · перемог 4 · чистих 2 · сер. 5:12")).toHaveLength(3);
    await flushArrowSync();
  });
});
