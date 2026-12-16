import { useEffectEvent, useLayoutEffect } from "react";
import { flushSync } from "react-dom";

import { pushBackHandler } from "@/lib/telegram/backButton";

// Registers the handler for as long as it is not null. A new handler function on a later render
// replaces the old one in place, so a re-render of a screen never takes the arrow from a dialog.
// Registration is a layout effect, so the stack changes in the same commit as the screen.
export function useTelegramBack(handler: (() => void) | null): void {
  const registered = handler !== null;
  const runHandler = useEffectEvent(() => {
    if (handler === null) {
      throw new Error("back handler ran after it was cleared");
    }
    handler();
  });

  useLayoutEffect(() => {
    if (!registered) {
      return undefined;
    }
    // Telegram calls outside React's events; flushSync commits a tap before the next one runs.
    return pushBackHandler(() => flushSync(() => runHandler()));
  }, [registered]);
}
