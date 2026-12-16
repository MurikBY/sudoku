import { vi } from "vitest";

import { initTelegramBackButton } from "@/lib/telegram/backButton";

// A Telegram BackButton that records show and hide and lets a test tap the arrow.
export function installFakeBackButton() {
  const listeners = new Set<() => void>();
  const button = {
    show: vi.fn(),
    hide: vi.fn(),
    onClick: vi.fn((listener: () => void) => {
      listeners.add(listener);
    }),
    offClick: vi.fn((listener: () => void) => {
      listeners.delete(listener);
    }),
  };
  window.Telegram = { WebApp: { BackButton: button } as unknown as TelegramWebApp };
  initTelegramBackButton();
  return {
    button,
    tap: () => listeners.forEach((listener) => listener()),
  };
}

// The arrow is shown or hidden in a microtask after the commit that changed the handlers.
export async function flushArrowSync() {
  await Promise.resolve();
}
