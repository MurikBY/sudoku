// @vitest-environment jsdom

import { act, fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { fetchGameHistory } from "@/api/games";
import { fetchPartyResults } from "@/api/parties";
import type { DifficultyStats, GameHistoryItem, PartyResults, UserStats } from "@/api/types";
import { apiErrorFromStatus } from "@/lib/api/apiError";
import type { Language } from "@/lib/i18n/language";
import { StatsPage } from "@/pages/StatsPage";
import { flushArrowSync, installFakeBackButton } from "@/test/fakeTelegramBackButton";
import { deferred, partyResultsFixture } from "@/test/fixtures";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

vi.mock("@/api/parties", () => ({ fetchPartyResults: vi.fn() }));
vi.mock("@/api/games", () => ({
  fetchGameHistory: vi.fn(),
  fetchGameReview: vi.fn(),
  fetchGameReviewByCode: vi.fn(),
}));

function renderPartyLink(onGoHome: () => void, onPartyDetailClosed: () => void) {
  return renderWithQueryClient(
    <StatsPage
      stats={null}
      period="all"
      loading={false}
      error={null}
      onPeriodChange={vi.fn()}
      onGoHome={onGoHome}
      onPlayDataReset={vi.fn()}
      initialMode="pvp"
      initialPartyId="party-1"
      onPartyDetailClosed={onPartyDetailClosed}
      onOpenReview={vi.fn()}
    />,
    "en",
  );
}

function difficultyStats(patch: Partial<DifficultyStats> = {}): DifficultyStats {
  return {
    avg_clean_seconds: 312,
    avg_completion_seconds: 340,
    avg_hints: 0.5,
    avg_pencil: 12.4,
    best_time_clean_seconds: 250,
    best_time_seconds: 240,
    clean_win_rate: 0.5,
    clean_wins: 2,
    games_completed: 4,
    games_started: 5,
    total_play_seconds: 1500,
    win_rate: 0.8,
    ...patch,
  };
}

function userStats(): UserStats {
  return {
    avg_completion_seconds: 340,
    avg_hints: 1.5,
    avg_pencil: 3,
    by_difficulty: {
      easy: difficultyStats(),
      medium: difficultyStats(),
      hard: difficultyStats(),
    },
    clean_win_rate: 0.5,
    clean_wins: 6,
    games_completed: 12,
    games_started: 15,
    total_play_seconds: 4500,
    win_rate: 0.8,
  };
}

function historyItem(): GameHistoryItem {
  return {
    completed_at: "2026-12-17T12:20:00Z",
    difficulty: "medium",
    display_name: "anna",
    elapsed_seconds: 489,
    hints_count: 0,
    id: "game-1",
    is_party: true,
    mistakes_count: 0,
    party_id: "party-1",
    pencil_count: 0,
    replay_available: true,
    share_code: "K7Q2MD",
    started_at: "2026-12-17T12:00:00Z",
    status: "completed",
  };
}

function renderStats(initialMode: "solo" | "pvp", language: Language) {
  return renderWithQueryClient(
    <StatsPage
      stats={userStats()}
      period="all"
      loading={false}
      error={null}
      onPeriodChange={vi.fn()}
      onGoHome={vi.fn()}
      onPlayDataReset={vi.fn()}
      initialMode={initialMode}
      onOpenReview={vi.fn()}
    />,
    language,
  );
}

describe("StatsPage", () => {
  it("returns from party results opened by a link to the Games list, then Home", async () => {
    const arrow = installFakeBackButton();
    const partyLoad = deferred<PartyResults>();
    vi.mocked(fetchPartyResults).mockReturnValue(partyLoad.promise);
    vi.mocked(fetchGameHistory).mockResolvedValue({ items: [], total: 0 });
    const onGoHome = vi.fn();
    const onPartyDetailClosed = vi.fn();
    renderPartyLink(onGoHome, onPartyDetailClosed);
    expect(screen.getByText("Loading party results…")).toBeInTheDocument();

    act(() => arrow.tap());
    expect(onGoHome).not.toHaveBeenCalled();
    expect(onPartyDetailClosed).toHaveBeenCalledOnce();
    expect(screen.queryByText("Loading party results…")).not.toBeInTheDocument();

    await act(async () => partyLoad.resolve(partyResultsFixture("party-1")));
    expect(screen.queryByText(/ABCD/)).not.toBeInTheDocument();

    act(() => arrow.tap());
    expect(onGoHome).toHaveBeenCalledOnce();
    await flushArrowSync();
  });

  it("goes Home when party results opened by a link fail to load", async () => {
    const arrow = installFakeBackButton();
    const partyLoad = deferred<PartyResults>();
    vi.mocked(fetchPartyResults).mockReturnValue(partyLoad.promise);
    vi.mocked(fetchGameHistory).mockResolvedValue({ items: [], total: 0 });
    const onGoHome = vi.fn();
    renderPartyLink(onGoHome, vi.fn());
    expect(screen.getByText("Loading party results…")).toBeInTheDocument();

    // act flushes the effect that closes the party view before the arrow is tapped.
    await act(async () => partyLoad.reject(apiErrorFromStatus(404)));
    expect(screen.getByText("That item no longer exists.")).toBeInTheDocument();
    expect(screen.queryByText("Loading party results…")).not.toBeInTheDocument();
    act(() => arrow.tap());

    expect(onGoHome).toHaveBeenCalledOnce();
    await flushArrowSync();
  });
});

describe("StatsPage in Belarusian", () => {
  it("prints the tabs, the periods, the overview and the table by level", async () => {
    installFakeBackButton();
    renderStats("solo", "be");

    const tabs = screen.getByRole("tablist", { name: "Рэжым статыстыкі" });
    expect(within(tabs).getByRole("tab", { name: "Статыстыка" })).toBeInTheDocument();
    expect(within(tabs).getByRole("tab", { name: "Гульні" })).toBeInTheDocument();
    const periods = screen.getByRole("tablist", { name: "Перыяд статыстыкі" });
    for (const period of ["Увесь час", "30 дзён", "7 дзён"]) {
      expect(within(periods).getByRole("tab", { name: period })).toBeInTheDocument();
    }
    for (const row of ["Пачата гульняў", "Чыстыя перамогі"]) {
      expect(screen.getByText(row)).toBeInTheDocument();
    }
    expect(screen.getByText("1,5")).toBeInTheDocument();

    const table = screen.getByRole("table");
    for (const heading of ["Паказчык", "Лёгкі", "Сярэдні", "Цяжкі"]) {
      expect(within(table).getByRole("columnheader", { name: heading })).toBeInTheDocument();
    }
    for (const row of ["Пачата", "Перамогі", "Чыстыя", "Чысты сярэдні", "Пазнак у сярэднім"]) {
      expect(within(table).getByRole("rowheader", { name: row })).toBeInTheDocument();
    }
    expect(within(table).getAllByText("0,5")).toHaveLength(3);
    await flushArrowSync();
  });

  it("asks Telegram to confirm the reset in Belarusian", async () => {
    installFakeBackButton();
    const showConfirm = vi.fn((_message: string, callback: (confirmed: boolean) => void) =>
      callback(false),
    );
    window.Telegram = {
      WebApp: { ...window.Telegram?.WebApp, showConfirm } as unknown as TelegramWebApp,
    };
    renderStats("solo", "be");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Скінуць статыстыку" }));
    });

    expect(showConfirm).toHaveBeenCalledExactlyOnceWith(
      "Гульні, рэйтынг і гісторыя сатруцца назаўжды.",
      expect.any(Function),
    );
    await flushArrowSync();
  });

  it("prints the Games list, its filters and the code search in Belarusian", async () => {
    installFakeBackButton();
    vi.mocked(fetchGameHistory).mockResolvedValue({ items: [historyItem()], total: 1 });
    renderStats("pvp", "be");

    const line = await screen.findByRole("button", { name: /17 снеж\. 2026, \d\d:\d\d/ });
    expect(line).toHaveTextContent(/^Партыя·17 снеж\. 2026, \d\d:\d\d·Сярэдні·8:09·$/);
    expect(within(line).getByLabelText("Завершана")).toBeInTheDocument();
    const difficulty = screen.getByLabelText("Складанасць");
    expect(within(difficulty).getByRole("option", { name: "Усе" })).toBeInTheDocument();
    expect(within(difficulty).getByRole("option", { name: "Цяжкі" })).toBeInTheDocument();
    const status = screen.getByLabelText("Статус");
    for (const option of ["У працэсе", "Завершаныя", "Пакінутыя"]) {
      expect(within(status).getByRole("option", { name: option })).toBeInTheDocument();
    }
    expect(screen.getByLabelText("Знайсці гульню")).toHaveAttribute("placeholder", "КОД");
    expect(screen.getByRole("button", { name: "Шукаць" })).toBeInTheDocument();
    await flushArrowSync();
  });
});
