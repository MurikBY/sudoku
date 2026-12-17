// @vitest-environment jsdom

import { fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchPreferences } from "@/api/users";
import { LanguageProvider } from "@/components/LanguageProvider";
import { useGameSettings } from "@/hooks/useGameSettings";
import { useUiText } from "@/hooks/useUiText";

vi.mock("@/api/users", () => ({
  fetchPreferences: vi.fn(),
  savePreferences: vi.fn(),
}));

function SettingsTitle() {
  const { t, setLanguage } = useUiText();
  return (
    <>
      <h1>{t("home.settings")}</h1>
      <button type="button" onClick={() => setLanguage("be")}>
        BY
      </button>
    </>
  );
}

function AppLanguage() {
  const settings = useGameSettings();
  return (
    <LanguageProvider language={settings.language} setLanguage={settings.setLanguage}>
      <SettingsTitle />
    </LanguageProvider>
  );
}

describe("LanguageProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    // The GET never answers: the screen shows the first frame.
    vi.mocked(fetchPreferences).mockReturnValue(new Promise(() => {}));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("draws the first frame in the cached language before the server answers", () => {
    localStorage.setItem("sudoku.language", "uk");

    render(<AppLanguage />);

    expect(screen.getByRole("heading")).toHaveTextContent("Налаштування");
    expect(document.documentElement.lang).toBe("uk");
  });

  it("redraws in the language that was set", () => {
    render(<AppLanguage />);
    expect(screen.getByRole("heading")).toHaveTextContent("Settings");

    fireEvent.click(screen.getByRole("button", { name: "BY" }));

    expect(screen.getByRole("heading")).toHaveTextContent("Налады");
    expect(document.documentElement.lang).toBe("be");
  });

  it("throws when text is read outside the provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(() => useUiText())).toThrow(
      "useUiText must be used inside LanguageProvider",
    );
  });
});
