// @vitest-environment jsdom

import { act, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { fetchGameHistory } from "@/api/games";
import { fetchPartyResults } from "@/api/parties";
import type { PartyResults } from "@/api/types";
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

describe("StatsPage", () => {
  it("returns from party results opened by a link to the Games list, then Home", async () => {
    const arrow = installFakeBackButton();
    const partyLoad = deferred<PartyResults>();
    vi.mocked(fetchPartyResults).mockReturnValue(partyLoad.promise);
    vi.mocked(fetchGameHistory).mockResolvedValue({ items: [], total: 0 });
    const onGoHome = vi.fn();
    const onPartyDetailClosed = vi.fn();
    renderWithQueryClient(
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
    );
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
});
