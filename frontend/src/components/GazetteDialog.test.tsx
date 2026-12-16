// @vitest-environment jsdom

import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { GazetteDialog, GazetteDialogTitle } from "@/components/GazetteDialog";
import { flushArrowSync, installFakeBackButton } from "@/test/fakeTelegramBackButton";

describe("GazetteDialog", () => {
  it("dismisses on a tap outside the panel, not on one inside it", async () => {
    installFakeBackButton();
    const onBackdropClick = vi.fn();
    render(
      <GazetteDialog label="Test dialog" onBack={vi.fn()} onBackdropClick={onBackdropClick}>
        <p>Body</p>
      </GazetteDialog>,
    );

    fireEvent.click(screen.getByText("Body"));
    expect(onBackdropClick).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("dialog", { name: "Test dialog" }).parentElement!);
    expect(onBackdropClick).toHaveBeenCalledOnce();
    await flushArrowSync();
  });

  it("holds the back arrow while it is mounted", async () => {
    const arrow = installFakeBackButton();
    const onBack = vi.fn();
    const view = render(
      <GazetteDialog label="Test dialog" onBack={onBack}>
        <p>Body</p>
      </GazetteDialog>,
    );
    await flushArrowSync();
    expect(arrow.button.show).toHaveBeenCalledOnce();

    act(() => arrow.tap());
    expect(onBack).toHaveBeenCalledOnce();
    view.unmount();
    await flushArrowSync();
    expect(arrow.button.hide).toHaveBeenCalledTimes(2);
  });

  it("shows the close button only when asked, disabled while busy", () => {
    const onClose = vi.fn();
    const view = render(<GazetteDialogTitle title="Lobby" />);
    expect(screen.queryByRole("button", { name: "Cancel lobby" })).not.toBeInTheDocument();

    view.rerender(
      <GazetteDialogTitle
        title="Lobby"
        close={{ label: "Cancel lobby", disabled: true, onClose }}
      />,
    );
    expect(screen.getByRole("button", { name: "Cancel lobby" })).toBeDisabled();

    view.rerender(
      <GazetteDialogTitle
        title="Lobby"
        close={{ label: "Cancel lobby", disabled: false, onClose }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancel lobby" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
