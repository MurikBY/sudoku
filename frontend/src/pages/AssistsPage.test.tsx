// @vitest-environment jsdom

import { act, fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_ASSISTS, ASSIST_ROWS } from "@/lib/play/gameSettings";
import { AssistsPage } from "@/pages/AssistsPage";
import { InfoPage } from "@/pages/InfoPage";
import { flushArrowSync, installFakeBackButton } from "@/test/fakeTelegramBackButton";
import { renderWithQueryClient } from "@/test/renderWithQueryClient";

function renderSettings(onGoHome: () => void = vi.fn()) {
  return renderWithQueryClient(
    <AssistsPage
      assists={DEFAULT_ASSISTS}
      assistRows={ASSIST_ROWS}
      onAssistToggle={vi.fn()}
      onOpenGuideAssists={vi.fn()}
      onGoHome={onGoHome}
    />,
    "en",
  );
}

describe("Settings language menu", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("redraws Settings in Belarusian when BY is chosen from the header menu", async () => {
    installFakeBackButton();
    renderSettings();
    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
    const menuButton = screen.getByRole("button", { name: "Language: English" });
    expect(menuButton.closest(".gazette-header-right")).not.toBeNull();
    expect(menuButton).toHaveAttribute("aria-haspopup", "menu");
    expect(menuButton).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByRole("menu", { name: "Language" });
    expect(within(menu).getByRole("menuitemradio", { name: "EN" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(within(menu).getByRole("menuitemradio", { name: "BY" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    fireEvent.click(within(menu).getByRole("menuitemradio", { name: "BY" }));

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Налады" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Мова: Беларуская" }));
    expect(
      within(screen.getByRole("menu", { name: "Мова" })).getByRole("menuitemradio", {
        name: "BY",
      }),
    ).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("Выгляд")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "светлы" })).toBeInTheDocument();
    expect(screen.getByText("Падсвечваць такія ж лічбы")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "@Murik_BY" }).parentElement).toHaveTextContent(
      "Аўтар – @Murik_BY. Ідэі і памылкі – пішыце.",
    );
    await flushArrowSync();
  });

  it("keeps no language row in the Settings body", async () => {
    installFakeBackButton();
    renderSettings();

    expect(screen.queryByText("Language")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Language: / })).toHaveLength(1);
    await flushArrowSync();
  });

  it("closes the open menu on back without leaving Settings", async () => {
    const arrow = installFakeBackButton();
    const onGoHome = vi.fn();
    renderSettings(onGoHome);

    fireEvent.click(screen.getByRole("button", { name: "Language: English" }));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    act(() => arrow.tap());

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Language: English" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(onGoHome).not.toHaveBeenCalled();
    act(() => arrow.tap());
    expect(onGoHome).toHaveBeenCalledOnce();
    await flushArrowSync();
  });

  it("closes the menu on a tap outside it and keeps the language", async () => {
    installFakeBackButton();
    renderSettings();

    fireEvent.click(screen.getByRole("button", { name: "Language: English" }));
    const backdrop = document.querySelector(".gazette-lang-menu-backdrop");
    if (backdrop === null) {
      throw new Error("the open menu has no backdrop");
    }
    fireEvent.click(backdrop);

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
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
