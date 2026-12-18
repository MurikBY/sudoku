// @vitest-environment jsdom

import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GameToolbar } from "@/components/GameToolbar";
import type { Language } from "@/lib/i18n/language";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

const CHAR_WIDTH_PX = 10;

// jsdom lays nothing out: the row is as wide as the test says, and its content is ten pixels
// a character of the text a reader sees, so a word hidden from the eye takes no room.
let rowWidthPx = 0;

function visibleTextLength(element: Element): number {
  const hidden = Array.from(element.querySelectorAll(".sr-only"));
  const hiddenLength = hidden.reduce((sum, node) => sum + (node.textContent ?? "").length, 0);
  return (element.textContent ?? "").length - hiddenLength;
}

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  private readonly callback: ResizeObserverCallback;
  private readonly targets: Element[] = [];

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }

  observe(target: Element) {
    this.targets.push(target);
  }

  disconnect() {
    this.targets.length = 0;
  }

  // Like the browser, an observer hears only about the elements it watches.
  fireFor(target: Element) {
    if (this.targets.includes(target)) {
      this.callback([], this as unknown as ResizeObserver);
    }
  }
}

function resizeElement(selector: string, widthPx: number) {
  rowWidthPx = widthPx;
  const target = document.querySelector(selector);
  if (target === null) {
    throw new Error(`no element matches ${selector}`);
  }
  act(() => FakeResizeObserver.instances.forEach((observer) => observer.fireFor(target)));
}

function resizeRow(widthPx: number) {
  resizeElement(".gazette-toolbar-row", widthPx);
}

// Once the word hides, the row is only as wide as its content: when the toolbar grows,
// the row keeps its size, and only the toolbar changes.
function widenToolbar(widthPx: number) {
  resizeElement(".gazette-toolbar", widthPx);
}

beforeEach(() => {
  FakeResizeObserver.instances = [];
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function (this: Element) {
    return this.classList.contains("gazette-toolbar-row") ? rowWidthPx : 0;
  });
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(function (this: Element) {
    if (!this.classList.contains("gazette-toolbar-row")) {
      return 0;
    }
    return Math.max(rowWidthPx, visibleTextLength(this) * CHAR_WIDTH_PX);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type ToolbarOptions = {
  hintsCount?: number;
  stickyDigit?: number | null;
  pencilActive?: boolean;
};

function toolbar({ hintsCount = 2, stickyDigit = null, pencilActive = false }: ToolbarOptions) {
  return (
    <GameToolbar
      formattedElapsed="1:05"
      mistakesCount={1}
      hintsCount={hintsCount}
      showMistakes
      mode={{ kind: "solo" }}
      stickyDigit={stickyDigit}
      pencilActive={pencilActive}
    />
  );
}

function renderToolbar(options: ToolbarOptions, language: Language = "en") {
  return renderWithQueryClient(toolbar(options), language);
}

// "·time 1:05·mistakes 1·hints 2·" is 30 characters, so 300px; 250px without "time ".
describe("GameToolbar counters row", () => {
  it("keeps the word time when the row has room for it", () => {
    rowWidthPx = 400;
    renderToolbar({});

    expect(screen.getByText("time")).not.toHaveClass("sr-only");
    expect(screen.getByText("1:05")).toBeInTheDocument();
  });

  it("hides only the word time from the eye when the row overflows, and keeps the time", () => {
    rowWidthPx = 290;
    renderToolbar({});

    expect(screen.getByText("time")).toHaveClass("sr-only");
    expect(screen.getByText("mistakes")).not.toHaveClass("sr-only");
    expect(screen.getByText("hints")).not.toHaveClass("sr-only");
    expect(screen.getByText("1:05")).not.toHaveClass("sr-only");
  });

  it("brings the word back when the row grows wide enough", () => {
    rowWidthPx = 290;
    renderToolbar({});
    expect(screen.getByText("time")).toHaveClass("sr-only");

    resizeRow(400);

    expect(screen.getByText("time")).not.toHaveClass("sr-only");
  });

  it("brings the word back when the toolbar widens while the row keeps its width", () => {
    rowWidthPx = 290;
    renderToolbar({});
    expect(screen.getByText("time")).toHaveClass("sr-only");

    widenToolbar(400);

    expect(screen.getByText("time")).not.toHaveClass("sr-only");
  });

  it("keeps the word hidden on the next render while the row is still too narrow for it", () => {
    rowWidthPx = 290;
    const view = renderToolbar({});
    expect(screen.getByText("time")).toHaveClass("sr-only");

    view.rerender(toolbar({}));

    expect(screen.getByText("time")).toHaveClass("sr-only");
  });

  it("measures again when a counter grows after the first render", () => {
    rowWidthPx = 305;
    const view = renderToolbar({ hintsCount: 2 });
    expect(screen.getByText("time")).not.toHaveClass("sr-only");

    view.rerender(toolbar({ hintsCount: 12 }));

    expect(screen.getByText("time")).toHaveClass("sr-only");
  });
});

describe("GameToolbar mode badges", () => {
  it("names the sticky digit and the pencil mode in the interface language", () => {
    rowWidthPx = 400;
    renderToolbar({ stickyDigit: 5, pencilActive: true }, "be");

    fireEvent.click(screen.getByRole("button", { name: "Зафіксаваная лічба 5" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "5 зафіксавана – націскайце пустыя клеткі.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Рэжым алоўка" }));
    expect(screen.getByRole("status")).toHaveTextContent("Аловак: ставіце пазнакі, а не лічбы.");
    expect(screen.getByText("час")).toBeInTheDocument();
  });
});
