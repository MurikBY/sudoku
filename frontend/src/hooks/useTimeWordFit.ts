import { useCallback, useLayoutEffect, useRef } from "react";

// Hidden only from the eye: a screen reader still reads the word.
const HIDDEN_WORD_CLASS = "sr-only";

// The word is measured while shown, so it comes back once the row has room for it again.
function fitWord(row: HTMLElement | null, word: HTMLElement | null) {
  if (row === null || word === null) {
    return;
  }
  word.classList.remove(HIDDEN_WORD_CLASS);
  word.classList.toggle(HIDDEN_WORD_CLASS, row.scrollWidth > row.clientWidth);
}

// The counters row drops the word "time" when it does not fit, and keeps the time itself.
// The class is set on the node directly: a state round trip would paint the overflowing row first.
export function useTimeWordFit() {
  const rowRef = useRef<HTMLDivElement | null>(null);
  const wordRef = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    fitWord(rowRef.current, wordRef.current);
  });

  const observeRow = useCallback((row: HTMLDivElement | null) => {
    rowRef.current = row;
    if (row === null) {
      return undefined;
    }
    const toolbar = row.parentElement;
    if (toolbar === null) {
      throw new Error("counters row is not inside the toolbar");
    }
    const observer = new ResizeObserver(() => fitWord(row, wordRef.current));
    observer.observe(row);
    // Once the word hides, the row is only as wide as its content and keeps that width when the
    // toolbar grows, so only the toolbar shows that the word fits again.
    observer.observe(toolbar);
    return () => {
      observer.disconnect();
      rowRef.current = null;
    };
  }, []);

  return { observeRow, wordRef };
}
