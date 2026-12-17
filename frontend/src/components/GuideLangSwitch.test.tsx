// @vitest-environment jsdom

import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { GuideLangSwitch } from "@/components/GuideLangSwitch";
import { useTelegramBack } from "@/hooks/useTelegramBack";
import { flushArrowSync, installFakeBackButton } from "@/test/fakeTelegramBackButton";

function GuideScreen({ onBack, onLangChange }: { onBack: () => void; onLangChange: () => void }) {
  useTelegramBack(onBack);
  return <GuideLangSwitch lang="en" onLangChange={onLangChange} />;
}

describe("GuideLangSwitch", () => {
  it("closes an open menu on back without leaving the screen", async () => {
    const arrow = installFakeBackButton();
    const onBack = vi.fn();
    render(<GuideScreen onBack={onBack} onLangChange={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Guide language: EN" }));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    act(() => arrow.tap());

    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(onBack).not.toHaveBeenCalled();
    act(() => arrow.tap());
    expect(onBack).toHaveBeenCalledOnce();
    await flushArrowSync();
  });

  it("closes the menu once a language is chosen", async () => {
    installFakeBackButton();
    const onLangChange = vi.fn();
    render(<GuideScreen onBack={vi.fn()} onLangChange={onLangChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Guide language: EN" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "UA" }));

    expect(onLangChange).toHaveBeenCalledWith("uk");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    await flushArrowSync();
  });
});
