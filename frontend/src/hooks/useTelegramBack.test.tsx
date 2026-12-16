// @vitest-environment jsdom

import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useTelegramBack } from "@/hooks/useTelegramBack";
import { flushArrowSync, installFakeBackButton } from "@/test/fakeTelegramBackButton";

function Screen({ onBack }: { onBack: () => void }) {
  useTelegramBack(onBack);
  return null;
}

function Dialog({ open, onBack }: { open: boolean; onBack: () => void }) {
  useTelegramBack(open ? onBack : null);
  return null;
}

describe("useTelegramBack", () => {
  let arrow: ReturnType<typeof installFakeBackButton>;

  beforeEach(() => {
    arrow = installFakeBackButton();
  });

  it("gives the arrow to an open dialog, then back to the screen under it", async () => {
    const screenBack = vi.fn();
    const dialogBack = vi.fn();
    const view = render(
      <>
        <Screen onBack={screenBack} />
        <Dialog open={false} onBack={dialogBack} />
      </>,
    );
    view.rerender(
      <>
        <Screen onBack={screenBack} />
        <Dialog open onBack={dialogBack} />
      </>,
    );
    act(() => arrow.tap());
    expect(dialogBack).toHaveBeenCalledOnce();
    expect(screenBack).not.toHaveBeenCalled();

    view.rerender(
      <>
        <Screen onBack={screenBack} />
        <Dialog open={false} onBack={dialogBack} />
      </>,
    );
    act(() => arrow.tap());
    expect(screenBack).toHaveBeenCalledOnce();
    expect(dialogBack).toHaveBeenCalledOnce();
    await flushArrowSync();
  });

  it("keeps the arrow up without a hide when one screen replaces another", async () => {
    const view = render(<Screen key="first" onBack={vi.fn()} />);
    await flushArrowSync();
    expect(arrow.button.show).toHaveBeenCalledOnce();
    arrow.button.hide.mockClear();

    view.rerender(<Screen key="second" onBack={vi.fn()} />);
    await flushArrowSync();

    expect(arrow.button.hide).not.toHaveBeenCalled();
    expect(arrow.button.show).toHaveBeenCalledOnce();
  });

  it("leaves the arrow with an open dialog when the screen renders a new handler", async () => {
    const firstScreenBack = vi.fn();
    const nextScreenBack = vi.fn();
    const dialogBack = vi.fn();
    const view = render(
      <>
        <Screen onBack={firstScreenBack} />
        <Dialog open onBack={dialogBack} />
      </>,
    );
    view.rerender(
      <>
        <Screen onBack={nextScreenBack} />
        <Dialog open onBack={dialogBack} />
      </>,
    );
    act(() => arrow.tap());
    expect(dialogBack).toHaveBeenCalledOnce();

    view.rerender(
      <>
        <Screen onBack={nextScreenBack} />
        <Dialog open={false} onBack={dialogBack} />
      </>,
    );
    act(() => arrow.tap());
    expect(nextScreenBack).toHaveBeenCalledOnce();
    expect(firstScreenBack).not.toHaveBeenCalled();
    await flushArrowSync();
  });

  it("hides the arrow when the last handler leaves", async () => {
    const view = render(<Screen onBack={vi.fn()} />);
    await flushArrowSync();
    arrow.button.hide.mockClear();

    view.unmount();
    await flushArrowSync();

    expect(arrow.button.hide).toHaveBeenCalledOnce();
  });
});
