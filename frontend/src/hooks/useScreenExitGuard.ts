import { useCallback, useEffect, useRef } from "react";

import type { ScreenState } from "@/hooks/screenState";

export type RunScreenExit = (exit: () => Promise<void>) => void;

// An exit awaits the server before it dispatches. A second back, or the solved-analysis timer,
// during that wait would dispatch onto the screen the first exit opens, so it is ignored.
export function useScreenExitGuard(screenName: ScreenState["name"]): RunScreenExit {
  const exitingRef = useRef(false);

  // Reopens after the next screen is committed: by then the old screen's timers are cleared.
  useEffect(() => {
    exitingRef.current = false;
  }, [screenName]);

  return useCallback((exit: () => Promise<void>) => {
    if (exitingRef.current) {
      return;
    }
    exitingRef.current = true;
    void exit().catch((error: unknown) => {
      exitingRef.current = false;
      throw error;
    });
  }, []);
}
