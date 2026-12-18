// @vitest-environment jsdom

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CompletionRecap, Game } from "@/api/types";
import { FinishScreen } from "@/components/FinishScreen";
import type { Language } from "@/lib/i18n/language";
import { FakeResizeObserver } from "@/test/fakeResizeObserver";
import { gameFixture } from "@/test/fixtures";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

function recap(patch: Partial<CompletionRecap>): CompletionRecap {
  return {
    clean: true,
    previous_avg_clean_seconds: 520,
    previous_best_clean_seconds: 400,
    global_avg_clean_seconds: 925,
    rating_rank: 4,
    previous_rating_rank: 7,
    ...patch,
  };
}

type Handlers = { onOpenRating: () => void; onOpenPartyResults: (() => void) | null };

function renderFinish(
  game: Game,
  completion: CompletionRecap,
  language: Language,
  handlers?: Handlers,
) {
  return renderWithQueryClient(
    <FinishScreen
      game={game}
      recap={completion}
      onOpenRating={handlers?.onOpenRating ?? vi.fn()}
      onOpenPartyResults={handlers === undefined ? null : handlers.onOpenPartyResults}
    />,
    language,
  );
}

const CLEAN_MEDIUM = gameFixture({
  difficulty: "medium",
  status: "completed",
  elapsed_seconds: 375,
  pencil_count: 38,
});

beforeEach(() => {
  FakeResizeObserver.instances = [];
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  document.documentElement.style.fontSize = "16px";
});

describe("FinishScreen result", () => {
  it("shows a clean win with a new place in Belarusian, without the old card", () => {
    const { container } = renderFinish(CLEAN_MEDIUM, recap({}), "be");

    expect(screen.getByRole("heading", { level: 1, name: "Пазл развязаны" })).toBeInTheDocument();
    const kicker = container.querySelector(".gazette-finish-kicker");
    expect(kicker).toHaveTextContent("Сярэдні · Чыстая перамога");
    expect(container.querySelector(".gazette-finish-time")?.textContent).toBe("6:15");
    expect(screen.getByText("Рэйтынг «Сярэдні»: #4 (было #7)")).toBeInTheDocument();
    expect(screen.getByText("На 2:25 хутчэй за ваш сярэдні")).toBeInTheDocument();
    expect(container.querySelector(".gazette-finish-counters")).toHaveTextContent(
      "памылкі 0· падказкі 0· пазнакі 38",
    );
    expect(screen.getByRole("button", { name: "Рэйтынг" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Вынікі партыі" })).not.toBeInTheDocument();
    expect(screen.queryByText("Дапамога на дошцы")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Закрыць" })).not.toBeInTheDocument();
  });

  it("names both reasons of a win that is not clean in Ukrainian, with the level alone above", () => {
    const game = gameFixture({
      ...CLEAN_MEDIUM,
      mistakes_count: 12,
      hints_count: 14,
      pencil_count: 312,
    });
    const { container } = renderFinish(
      game,
      recap({ clean: false, rating_rank: null, previous_rating_rank: null }),
      "uk",
    );

    // The no-break space keeps «без рейтингу» on one line when the reason wraps.
    expect(container.querySelector(".gazette-finish-reason")?.textContent).toBe(
      "З помилками й підказками – без\u00a0рейтингу",
    );
    expect(container.querySelector(".gazette-finish-kicker")).toHaveTextContent(/^Середня$/);
    expect(screen.queryByText("Чиста перемога")).not.toBeInTheDocument();
    expect(container.querySelector(".gazette-finish-counters")).toHaveTextContent(
      "помилки 12· підказки 14· позначки 312",
    );
  });

  it("says first clean win instead of the scale, and the entry into the rating", () => {
    renderFinish(
      CLEAN_MEDIUM,
      recap({
        previous_avg_clean_seconds: null,
        previous_best_clean_seconds: null,
        previous_rating_rank: null,
      }),
      "en",
    );

    expect(screen.getByText("Entered Medium rating at #4")).toBeInTheDocument();
    expect(screen.getByText("First clean win on this level")).toBeInTheDocument();
    expect(screen.queryByText("This game")).not.toBeInTheDocument();
  });

  it("leaves out the comparison for a win that is not clean without a clean average", () => {
    const { container } = renderFinish(
      gameFixture({ ...CLEAN_MEDIUM, hints_count: 2 }),
      recap({
        clean: false,
        previous_avg_clean_seconds: null,
        previous_best_clean_seconds: null,
        rating_rank: null,
        previous_rating_rank: null,
      }),
      "en",
    );

    expect(container.querySelectorAll(".gazette-finish-group")).toHaveLength(3);
    expect(screen.queryByText("First clean win on this level")).not.toBeInTheDocument();
  });

  it("keeps the status line in place when the place and the record did not change", () => {
    const { container } = renderFinish(
      CLEAN_MEDIUM,
      recap({ rating_rank: 4, previous_rating_rank: 4, previous_best_clean_seconds: 375 }),
      "en",
    );

    expect(container.querySelector(".gazette-finish-status")).toBeEmptyDOMElement();
  });

  it("shrinks a time longer than 99:59 by five to its length", () => {
    const { container } = renderFinish(
      gameFixture({ ...CLEAN_MEDIUM, elapsed_seconds: 7530 }),
      recap({}),
      "en",
    );

    const time = container.querySelector<HTMLElement>(".gazette-finish-time");
    expect(time?.textContent).toBe("125:30");
    expect(time?.style.getPropertyValue("--finish-time-chars")).toBe("6");
  });
});

describe("FinishScreen scale", () => {
  it("reads each label with its time, in the order this game, your average, everyone", () => {
    const { container } = renderFinish(CLEAN_MEDIUM, recap({}), "en");

    const labels = Array.from(container.querySelectorAll(".gazette-finish-scale-label"));
    expect(labels.map((label) => label.textContent)).toEqual([
      "This game 6:15",
      "Your average 8:40",
      "Everyone 15:25",
    ]);
    expect(container.querySelector(".gazette-finish-scale-track")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });
});

describe("FinishScreen links", () => {
  it("opens Party results and Rating from a party game", async () => {
    const handlers = { onOpenRating: vi.fn(), onOpenPartyResults: vi.fn() };
    renderFinish(CLEAN_MEDIUM, recap({}), "en", handlers);

    await userEvent.click(screen.getByRole("button", { name: "Party results" }));
    await userEvent.click(screen.getByRole("button", { name: "Rating" }));

    expect(handlers.onOpenPartyResults).toHaveBeenCalledOnce();
    expect(handlers.onOpenRating).toHaveBeenCalledOnce();
  });
});
