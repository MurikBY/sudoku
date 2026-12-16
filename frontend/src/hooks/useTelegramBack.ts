import { useEffect, useEffectEvent } from "react";

import { pushBackHandler } from "@/lib/telegram/backButton";

// Registers the handler for as long as it is not null. A new handler function on a later render
// replaces the old one in place, so a re-render of a screen never takes the arrow from a dialog.
export function useTelegramBack(handler: (() => void) | null): void {
  const registered = handler !== null;
  const runHandler = useEffectEvent(() => {
    if (handler === null) {
      throw new Error("back handler ran after it was cleared");
    }
    handler();
  });

  useEffect(() => {
    if (!registered) {
      return undefined;
    }
    return pushBackHandler(() => runHandler());
  }, [registered]);
}
