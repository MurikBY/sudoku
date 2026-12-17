// @vitest-environment jsdom

import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_ASSISTS, ASSIST_ROWS } from "@/lib/play/gameSettings";
import { AssistsPage } from "@/pages/AssistsPage";
import { InfoPage } from "@/pages/InfoPage";
import { flushArrowSync, installFakeBackButton } from "@/test/fakeTelegramBackButton";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

function renderSettings() {
  return renderWithQueryClient(
    <AssistsPage
      assists={DEFAULT_ASSISTS}
      assistRows={ASSIST_ROWS}
      onAssistToggle={vi.fn()}
      onOpenGuideAssists={vi.fn()}
      onGoHome={vi.fn()}
    />,
    "en",
  );
}

describe("Settings language picker", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("redraws Settings in Belarusian when BY is tapped", async () => {
    installFakeBackButton();
    renderSettings();
    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Language: English" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.click(screen.getByRole("button", { name: "Language: Беларуская" }));

    expect(screen.getByRole("heading", { name: "Налады" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Мова: Беларуская" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Мова: English" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByText("Выгляд")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "светлы" })).toBeInTheDocument();
    expect(screen.getByText("Падсвечваць такія ж лічбы")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "@Murik_BY" }).parentElement).toHaveTextContent(
      "Аўтар – @Murik_BY. Ідэі і памылкі – пішыце.",
    );
    await flushArrowSync();
  });

  it("leaves the Guide header without a language button", async () => {
    installFakeBackButton();
    renderWithQueryClient(
      <InfoPage
        onBack={vi.fn()}
        rubricId={null}
        onRubricIdChange={vi.fn()}
        onOpenLearn={vi.fn()}
      />,
      "en",
    );

    expect(screen.getByRole("heading", { name: "Guide" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /language/i })).not.toBeInTheDocument();
    expect(document.querySelector(".gazette-header-right")).toBeEmptyDOMElement();
    await flushArrowSync();
  });
});
