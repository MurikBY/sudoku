// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AppErrorBoundary } from "@/components/AppErrorBoundary";

function ThrowingChild(): never {
  throw new Error("render failed");
}

function renderFailingApp() {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  render(
    <AppErrorBoundary>
      <ThrowingChild />
    </AppErrorBoundary>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("AppErrorBoundary", () => {
  it("renders the Reload button in English when no language is saved", () => {
    renderFailingApp();

    expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
    expect(screen.getByText("Something went wrong.")).toBeInTheDocument();
  });

  it("speaks the saved language, since it stands above the language provider", () => {
    localStorage.setItem("sudoku.language", "be");
    renderFailingApp();

    expect(screen.getByRole("button", { name: "Перазагрузіць" })).toBeInTheDocument();
    expect(screen.getByText("Нешта пайшло не так.")).toBeInTheDocument();
  });
});
