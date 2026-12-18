// @vitest-environment jsdom

import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  PlayFromHere,
  ReplayControls,
  ReplayStepCount,
  ReviewMeta,
  ReviewShareActions,
} from "@/components/GameReviewSections";
import type { useReviewReplay } from "@/hooks/useReviewReplay";
import type { useReviewShare } from "@/hooks/useReviewShare";
import { gameReviewFixture } from "@/test/fixtures";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

type ReviewShare = ReturnType<typeof useReviewShare>;
type ReviewReplay = ReturnType<typeof useReviewReplay>;

function share(patch: Partial<ReviewShare> = {}): ReviewShare {
  return {
    copiedKind: null,
    copyError: null,
    sendNotice: null,
    isSendingBoard: false,
    handleCopyCode: vi.fn(async () => undefined),
    handleCopyBoard: vi.fn(async () => undefined),
    handleDownloadBoard: vi.fn(async () => undefined),
    ...patch,
  };
}

function replay(isPlaying: boolean): ReviewReplay {
  return {
    cursor: 3,
    maxCursor: 10,
    isPlaying,
    currentGrid: "",
    notes: {},
    reviewWrongDigitIndices: new Set<number>(),
    flashedCellIndices: new Set<number>(),
    scrubDisabled: false,
    handleStepBack: vi.fn(),
    handleStepToStart: vi.fn(),
    handleStepForward: vi.fn(),
    handleStepToEnd: vi.fn(),
    handleTogglePlay: vi.fn(),
  } as unknown as ReviewReplay;
}

describe("ReviewMeta", () => {
  it("prints the party link, the level, the status and the counters in Belarusian", () => {
    const review = {
      ...gameReviewFixture("party-1"),
      difficulty: "medium" as const,
      elapsed_seconds: 489,
      mistakes_count: 2,
      hints_count: 1,
      pencil_count: 14,
    };
    renderWithQueryClient(<ReviewMeta review={review} onOpenParty={vi.fn()} />, "be");

    expect(screen.getByRole("button", { name: "Партыя" })).toBeInTheDocument();
    expect(screen.getByText("Сярэдні")).toBeInTheDocument();
    expect(screen.getByText("Завершана")).toBeInTheDocument();
    expect(screen.getByText("памылкі")).toHaveTextContent("памылкі 2");
    expect(screen.getByText("падказкі")).toHaveTextContent("падказкі 1");
    expect(screen.getByText("пазнакі")).toHaveTextContent("пазнакі 14");
  });
});

describe("ReviewShareActions", () => {
  it("builds the export line around two working buttons in English", () => {
    const actions = share();
    renderWithQueryClient(<ReviewShareActions shareCode="K7Q2MD" share={actions} />, "en");

    expect(screen.getByText(/Board for AI Help/)).toHaveTextContent(
      "Copy / Download Board for AI Help",
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    expect(actions.handleCopyBoard).toHaveBeenCalledOnce();
    expect(actions.handleDownloadBoard).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Copy K7Q2MD" })).toBeInTheDocument();
  });

  it("puts the buttons where the Belarusian sentence has them", () => {
    renderWithQueryClient(<ReviewShareActions shareCode="K7Q2MD" share={share()} />, "be");

    expect(screen.getByText(/дошку для ШІ/)).toHaveTextContent(
      "Скапіяваць / Спампаваць дошку для ШІ",
    );
    expect(screen.getByRole("button", { name: "Скапіяваць K7Q2MD" })).toBeInTheDocument();
  });

  it("names the sending, the sent file and a failed copy in Ukrainian", () => {
    const view = renderWithQueryClient(
      <ReviewShareActions shareCode="K7Q2MD" share={share({ isSendingBoard: true })} />,
      "uk",
    );
    expect(screen.getByRole("button", { name: "Надсилаємо" })).toBeDisabled();

    view.rerender(
      <ReviewShareActions
        shareCode="K7Q2MD"
        share={share({ copiedKind: "sent", sendNotice: "review.sentNotice" })}
      />,
    );
    expect(screen.getByRole("button", { name: "Надіслано" })).toBeInTheDocument();
    expect(screen.getByText("Файл надіслано в чат із ботом.")).toBeInTheDocument();

    view.rerender(
      <ReviewShareActions
        shareCode="K7Q2MD"
        share={share({ copiedKind: "code", copyError: "review.boardFail" })}
      />,
    );
    expect(screen.getByRole("button", { name: "Скопійовано!" })).toBeInTheDocument();
    expect(screen.getByText("Дошку не скопійовано")).toBeInTheDocument();
  });
});

describe("ReplayControls", () => {
  it("labels the replay buttons in Belarusian", () => {
    renderWithQueryClient(<ReplayControls replay={replay(false)} />, "be");

    for (const name of ["Да першага ходу", "Крок назад", "Прайграць паўтор", "Крок наперад"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "Да апошняга ходу" })).toBeInTheDocument();
  });

  it("names the pause while the replay runs", () => {
    renderWithQueryClient(<ReplayControls replay={replay(true)} />, "uk");

    expect(screen.getByRole("button", { name: "Пауза повтору" })).toBeInTheDocument();
  });
});

describe("ReplayStepCount", () => {
  it("counts the moves in the interface language", () => {
    const view = renderWithQueryClient(<ReplayStepCount cursor={3} maxCursor={10} />, "en");
    expect(screen.getByText("Step 3/10")).toBeInTheDocument();

    view.unmount();
    renderWithQueryClient(<ReplayStepCount cursor={3} maxCursor={10} />, "uk");
    expect(screen.getByText("Хід 3/10")).toBeInTheDocument();
  });
});

describe("PlayFromHere", () => {
  it("says in one line that the game is not finished yet", () => {
    const closed = <PlayFromHere available={false} busy={false} error={null} onPlay={vi.fn()} />;
    const view = renderWithQueryClient(closed, "en");
    const note = screen.getByText("This game is not finished yet.");
    expect(note.tagName).toBe("P");
    expect(note.querySelector("br")).toBeNull();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    view.unmount();
    renderWithQueryClient(closed, "be");
    expect(screen.getByText("Гульня яшчэ не скончана.")).toBeInTheDocument();
  });

  it("says in Ukrainian that the game is not finished yet", () => {
    renderWithQueryClient(
      <PlayFromHere available={false} busy={false} error={null} onPlay={vi.fn()} />,
      "uk",
    );
    expect(screen.getByText("Гра ще не завершена.")).toBeInTheDocument();
  });

  it("names the button, its busy state and an error in Belarusian", () => {
    const view = renderWithQueryClient(
      <PlayFromHere available busy={false} error="err.server" onPlay={vi.fn()} />,
      "be",
    );
    expect(screen.getByRole("button", { name: "Гуляць з гэтага ходу" })).toBeInTheDocument();
    expect(screen.getByText("Памылка сервера. Паспрабуйце пазней.")).toBeInTheDocument();

    view.rerender(<PlayFromHere available busy error={null} onPlay={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Пачынаем…" })).toBeDisabled();
  });
});
