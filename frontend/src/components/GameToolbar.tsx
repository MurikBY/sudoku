import {
  useEffect,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from "react";

import { LabeledMetric } from "@/components/LabeledMetric";
import type { UiTextKey } from "@/content/uiText/en";
import type { TemplateParams } from "@/content/uiText/fillTemplate";
import { useTimeWordFit } from "@/hooks/useTimeWordFit";
import { useUiText } from "@/hooks/useUiText";
import { formatByNickname } from "@/lib/format/formatByNickname";
import type { PlayMode } from "@/lib/play/playMode";

const TOOLBAR_MODE_HINT_MS = 2500;

type ToolbarModeHint = "sticky" | "pencil";

type GameToolbarProps = {
  formattedElapsed: string;
  mistakesCount: number;
  hintsCount: number;
  showMistakes: boolean;
  isPaused?: boolean;
  mode: PlayMode;
  stickyDigit: number | null;
  pencilActive: boolean;
};

export function GameToolbar({
  formattedElapsed,
  mistakesCount,
  hintsCount,
  showMistakes,
  isPaused = false,
  mode,
  stickyDigit,
  pencilActive,
}: GameToolbarProps) {
  const { language, t } = useUiText();
  const { shownHint, toggleModeHint } = useToolbarModeHint(stickyDigit, pencilActive);
  const { observeRow, wordRef } = useTimeWordFit();

  if (mode.kind === "analysis") {
    return (
      <div className="gazette-toolbar">
        <span className="gazette-toolbar-analysis-by">
          {formatByNickname(mode.solverDisplayName, language)}
        </span>
      </div>
    );
  }

  return (
    <div className="gazette-toolbar">
      <div ref={observeRow} className="gazette-toolbar-row">
        <ToolbarModeSlot>
          {stickyDigit !== null && (
            <ToolbarModeButton
              label={t("play.stickyAria", { n: stickyDigit })}
              expanded={shownHint === "sticky"}
              onToggle={() => toggleModeHint("sticky")}
            >
              <span className="gazette-toolbar-sticky-digit">{stickyDigit}</span>
            </ToolbarModeButton>
          )}
        </ToolbarModeSlot>
        <span className="gazette-toolbar-dot gazette-toolbar-dot-mode" aria-hidden="true">
          ·
        </span>
        <ToolbarMetrics
          timeWordRef={wordRef}
          showTime={mode.kind === "solo"}
          time={isPaused ? `${formattedElapsed} ‖` : formattedElapsed}
          showMistakes={showMistakes}
          mistakesCount={mistakesCount}
          hintsCount={hintsCount}
        />
        <span className="gazette-toolbar-dot gazette-toolbar-dot-mode" aria-hidden="true">
          ·
        </span>
        <ToolbarModeSlot>
          {pencilActive && (
            <ToolbarModeButton
              label={t("play.pencilAria")}
              expanded={shownHint === "pencil"}
              onToggle={() => toggleModeHint("pencil")}
            >
              <ToolbarPencilGlyph />
            </ToolbarModeButton>
          )}
        </ToolbarModeSlot>
      </div>
      {shownHint !== null && (
        <p
          id="gazette-toolbar-mode-hint"
          className="gazette-toolbar-mode-hint"
          role="status"
          aria-live="polite"
        >
          {t(...toolbarModeHintMessage(shownHint, stickyDigit))}
        </p>
      )}
    </div>
  );
}

// A tapped mode badge explains itself for a moment, and the hint goes when its mode ends.
function useToolbarModeHint(stickyDigit: number | null, pencilActive: boolean) {
  const [modeHint, setModeHint] = useState<ToolbarModeHint | null>(null);
  const shownHint = visibleToolbarModeHint(modeHint, stickyDigit, pencilActive);
  if (modeHint !== null && shownHint === null) {
    setModeHint(null);
  }

  useEffect(() => {
    if (shownHint === null) {
      return;
    }
    const timeoutId = window.setTimeout(() => setModeHint(null), TOOLBAR_MODE_HINT_MS);
    return () => window.clearTimeout(timeoutId);
  }, [shownHint]);

  function toggleModeHint(nextHint: ToolbarModeHint) {
    setModeHint((current) => (current === nextHint ? null : nextHint));
  }

  return { shownHint, toggleModeHint };
}

function ToolbarDot() {
  return (
    <span className="gazette-toolbar-dot" aria-hidden="true">
      ·
    </span>
  );
}

type ToolbarMetricsProps = {
  timeWordRef: Ref<HTMLSpanElement>;
  showTime: boolean;
  time: string;
  showMistakes: boolean;
  mistakesCount: number;
  hintsCount: number;
};

function ToolbarMetrics({
  timeWordRef,
  showTime,
  time,
  showMistakes,
  mistakesCount,
  hintsCount,
}: ToolbarMetricsProps) {
  const { t } = useUiText();
  return (
    <>
      {showTime && (
        <LabeledMetric layout="inline" label={t("play.time")} value={time} labelRef={timeWordRef} />
      )}
      {showMistakes && (
        <>
          {showTime && <ToolbarDot />}
          <LabeledMetric layout="inline" label={t("play.mistakes")} value={mistakesCount} />
        </>
      )}
      <ToolbarDot />
      <LabeledMetric layout="inline" label={t("play.hints")} value={hintsCount} />
    </>
  );
}

function visibleToolbarModeHint(
  modeHint: ToolbarModeHint | null,
  stickyDigit: number | null,
  pencilActive: boolean,
): ToolbarModeHint | null {
  if (modeHint === "sticky" && stickyDigit !== null) {
    return "sticky";
  }
  if (modeHint === "pencil" && pencilActive) {
    return "pencil";
  }
  return null;
}

function toolbarModeHintMessage(
  modeHint: ToolbarModeHint,
  stickyDigit: number | null,
): [UiTextKey, TemplateParams] {
  if (modeHint === "sticky") {
    if (stickyDigit === null) {
      throw new Error("stickyDigit required for sticky toolbar hint");
    }
    return ["play.stickyHint", { n: stickyDigit }];
  }
  return ["play.pencilHint", {}];
}

function stopToolbarHintPointer(event: ReactPointerEvent<HTMLElement>) {
  event.stopPropagation();
}

function ToolbarModeSlot({ children }: { children?: ReactNode }) {
  return <span className="gazette-toolbar-mode-slot">{children}</span>;
}

function ToolbarModeButton({
  label,
  expanded,
  onToggle,
  children,
}: {
  label: string;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="gazette-toolbar-mode-btn"
      aria-label={label}
      aria-expanded={expanded}
      aria-controls={expanded ? "gazette-toolbar-mode-hint" : undefined}
      onPointerDown={stopToolbarHintPointer}
      onClick={onToggle}
    >
      {children}
    </button>
  );
}

function ToolbarPencilGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden>
      <path d="M12 20h9" strokeLinecap="round" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" strokeLinejoin="round" />
    </svg>
  );
}
