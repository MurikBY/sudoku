// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fetchPreferences, savePreferences } from "@/api/users";
import { useGameSettings } from "@/hooks/useGameSettings";
import type { Language } from "@/lib/i18n/language";
import { DEFAULT_ASSISTS, DEFAULT_GAME_SETTINGS } from "@/lib/play/gameSettings";
import { settingsToPreferences, type UserPreferences } from "@/lib/play/preferencesSync";

vi.mock("@/api/users", () => ({
  fetchPreferences: vi.fn(),
  savePreferences: vi.fn(),
}));

const LANGUAGE_KEY = "sudoku.language";
const LEGACY_KEY = "sudoku.infoGuide.lang";
const SETTINGS_KEY = "sudoku.gameSettings.v3";

function serverPreferences(language: Language): UserPreferences {
  return settingsToPreferences(DEFAULT_GAME_SETTINGS, language);
}

function savedPreferences(): UserPreferences[] {
  return vi.mocked(savePreferences).mock.calls.map(([preferences]) => preferences);
}

// Runs the GET, the PUT it may need, and the 400 ms debounce after hydration.
async function hydrate() {
  const view = renderHook(() => useGameSettings());
  await act(async () => {
    await vi.runAllTimersAsync();
  });
  expect(view.result.current.hydrated).toBe(true);
  return view;
}

describe("useGameSettings language hydration", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    document.documentElement.lang = "";
    vi.mocked(fetchPreferences).mockReset();
    vi.mocked(savePreferences).mockReset();
    vi.mocked(savePreferences).mockImplementation(async (preferences) => preferences);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("moves a Guide language over the server's English with one PUT and drops the key", async () => {
    localStorage.setItem(LEGACY_KEY, "by");
    vi.mocked(fetchPreferences).mockResolvedValue(serverPreferences("en"));

    const { result } = await hydrate();

    expect(result.current.language).toBe("be");
    expect(savedPreferences()).toEqual([serverPreferences("be")]);
    expect(localStorage.getItem(LEGACY_KEY)).toBeNull();
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe("be");
  });

  it("keeps a language the server already has and drops the Guide key without a PUT", async () => {
    localStorage.setItem(LEGACY_KEY, "ua");
    vi.mocked(fetchPreferences).mockResolvedValue(serverPreferences("be"));

    const { result } = await hydrate();

    expect(result.current.language).toBe("be");
    expect(savePreferences).not.toHaveBeenCalled();
    expect(localStorage.getItem(LEGACY_KEY)).toBeNull();
  });

  it("keeps the Guide key when the PUT that moves it fails", async () => {
    localStorage.setItem(LEGACY_KEY, "by");
    vi.mocked(fetchPreferences).mockResolvedValue(serverPreferences("en"));
    vi.mocked(savePreferences).mockRejectedValue(new Error("offline"));

    const { result } = await hydrate();

    expect(savePreferences).toHaveBeenCalledOnce();
    expect(localStorage.getItem(LEGACY_KEY)).toBe("by");
    expect(result.current.language).toBe("be");
  });

  it("keeps the first-frame language and the Guide key when the GET fails", async () => {
    localStorage.setItem(LANGUAGE_KEY, "uk");
    localStorage.setItem(LEGACY_KEY, "by");
    vi.mocked(fetchPreferences).mockRejectedValue(new Error("offline"));

    const { result } = await hydrate();

    expect(result.current.language).toBe("uk");
    expect(localStorage.getItem(LEGACY_KEY)).toBe("by");
    expect(savePreferences).not.toHaveBeenCalled();
  });

  it("sends the Guide language and local settings over server defaults in one PUT", async () => {
    localStorage.setItem(LEGACY_KEY, "by");
    const localSettings = { difficulty: "hard" as const, assists: { ...DEFAULT_ASSISTS } };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(localSettings));
    vi.mocked(fetchPreferences).mockResolvedValue(serverPreferences("en"));

    const { result } = await hydrate();

    expect(savedPreferences()).toEqual([settingsToPreferences(localSettings, "be")]);
    expect(result.current.difficulty).toBe("hard");
    expect(result.current.language).toBe("be");
  });

  it("drops an unknown Guide value without moving it", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    localStorage.setItem(LEGACY_KEY, "ru");
    vi.mocked(fetchPreferences).mockResolvedValue(serverPreferences("en"));

    const { result } = await hydrate();

    expect(consoleError).toHaveBeenCalledWith(expect.stringContaining(LEGACY_KEY));
    expect(localStorage.getItem(LEGACY_KEY)).toBeNull();
    expect(savePreferences).not.toHaveBeenCalled();
    expect(result.current.language).toBe("en");
  });

  it("drops an unknown Guide value even when the GET fails", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    localStorage.setItem(LEGACY_KEY, "ru");
    vi.mocked(fetchPreferences).mockRejectedValue(new Error("offline"));

    const { result } = await hydrate();

    expect(consoleError).toHaveBeenCalledWith(expect.stringContaining(LEGACY_KEY));
    expect(localStorage.getItem(LEGACY_KEY)).toBeNull();
    expect(result.current.language).toBe("en");
  });

  it("starts in English over a broken copy and rewrites it after hydration", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    localStorage.setItem(LANGUAGE_KEY, "xx");
    let answer: (preferences: UserPreferences) => void = () => {};
    vi.mocked(fetchPreferences).mockReturnValue(new Promise((resolve) => (answer = resolve)));

    const { result } = renderHook(() => useGameSettings());

    expect(result.current.language).toBe("en");
    expect(consoleError).toHaveBeenCalledWith(expect.stringContaining(LANGUAGE_KEY));
    await act(async () => {
      answer(serverPreferences("uk"));
      await vi.runAllTimersAsync();
    });
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe("uk");
  });
});

describe("useGameSettings language change", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    vi.mocked(fetchPreferences).mockReset();
    vi.mocked(savePreferences).mockReset();
    vi.mocked(savePreferences).mockImplementation(async (preferences) => preferences);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("switches <html lang> and the copy at once and sends one PUT after 400 ms", async () => {
    vi.mocked(fetchPreferences).mockResolvedValue(serverPreferences("en"));
    const { result } = await hydrate();
    expect(document.documentElement.lang).toBe("en");

    act(() => result.current.setLanguage("uk"));
    act(() => result.current.setLanguage("be"));

    expect(document.documentElement.lang).toBe("be");
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe("be");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(399);
    });
    expect(savePreferences).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(savedPreferences()).toEqual([serverPreferences("be")]);
  });
});
