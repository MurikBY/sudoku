// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { CompletionRecap, Difficulty } from "@/api/types";
import { CompletionCard } from "@/components/CompletionCard";
import type { Language } from "@/lib/i18n/language";
import { DEFAULT_ASSISTS } from "@/lib/play/gameSettings";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

function recap(patch: Partial<CompletionRecap>): CompletionRecap {
  return {
    clean: true,
    rating_rank: null,
    previous_rating_rank: null,
    previous_avg_clean_seconds: 300,
    previous_best_clean_seconds: 280,
    global_avg_clean_seconds: 360,
    ...patch,
  };
}

function renderCard(completion: CompletionRecap, difficulty: Difficulty, language: Language) {
  return renderWithQueryClient(
    <CompletionCard
      difficulty={difficulty}
      formattedElapsed="4:12"
      mistakesCount={0}
      hintsCount={1}
      pencilCount={2}
      completion={completion}
      assists={{ ...DEFAULT_ASSISTS, stickyDigit: false }}
      onClose={vi.fn()}
      onOpenRating={vi.fn()}
    />,
    language,
  );
}

describe("CompletionCard rating line", () => {
  it("announces a first entry into the rating with the level and the rank", () => {
    renderCard(recap({ rating_rank: 3 }), "medium", "en");
    expect(screen.getByText("Entered Medium rating at #3")).toBeInTheDocument();
  });

  it("announces a first entry in Belarusian with the level in quotes", () => {
    renderCard(recap({ rating_rank: 3 }), "medium", "be");
    expect(screen.getByText("Вы ў рэйтынгу «Сярэдні»: #3")).toBeInTheDocument();
  });

  it("announces a move with the new and the old rank", () => {
    renderCard(recap({ rating_rank: 2, previous_rating_rank: 5 }), "hard", "en");
    expect(screen.getByText("Moved to #2 in Hard rating (from #5)")).toBeInTheDocument();
  });

  it("announces a move in Ukrainian with the old rank in brackets", () => {
    renderCard(recap({ rating_rank: 2, previous_rating_rank: 5 }), "hard", "uk");
    expect(screen.getByText("Рейтинг «Важка»: #2 (було #5)")).toBeInTheDocument();
  });

  it("says nothing about the rating when the place did not change or there is none", () => {
    renderCard(recap({ rating_rank: 4, previous_rating_rank: 4 }), "easy", "en");
    expect(screen.queryByText(/rating at|in Easy rating/)).not.toBeInTheDocument();

    renderCard(recap({ clean: false }), "easy", "be");
    expect(screen.queryByText(/Вы ў рэйтынгу|Рэйтынг «/)).not.toBeInTheDocument();
  });
});

describe("CompletionCard body", () => {
  it("prints the card, the metrics and the board help in Belarusian", () => {
    renderCard(recap({ clean: false }), "medium", "be");

    expect(screen.getByRole("heading", { name: "Пазл развязаны" })).toBeInTheDocument();
    expect(screen.getByText("Узровень: Сярэдні")).toBeInTheDocument();
    expect(screen.getByText("Перамога не чыстая")).toBeInTheDocument();
    for (const label of ["Час", "Памылкі", "Падказкі", "Пазнакі"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByText("Ваш чысты сярэдні – 5:00")).toBeInTheDocument();
    expect(screen.getByText("Чысты сярэдні ўсіх – 6:00")).toBeInTheDocument();
    expect(screen.getByText("Дапамога на дошцы")).toBeInTheDocument();
    expect(screen.getAllByText("Укл.")).toHaveLength(6);
    expect(screen.getAllByText("Выкл.")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Да рэйтынгу" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Закрыць" })).toBeInTheDocument();
  });
});
