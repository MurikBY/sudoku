import type { CSSProperties, Ref } from "react";

import { useScaleLabelLayout } from "@/hooks/useScaleLabelLayout";
import { useUiText } from "@/hooks/useUiText";
import { cn } from "@/lib/classNames";
import { formatElapsedSeconds } from "@/lib/format/formatElapsedSeconds";
import { SCALE_TICKS, scalePositions, type ScaleValues } from "@/lib/play/timeScale";

type ScaleLabelProps = {
  labelRef: Ref<HTMLParagraphElement>;
  center: number | null;
  label: string;
  seconds: number;
  thisGame?: boolean;
};

// Hidden until measured: the first measure runs before the first paint.
function labelStyle(center: number | null): CSSProperties {
  if (center === null) {
    return { visibility: "hidden" };
  }
  return { transform: `translateX(calc(${center}px - 50%))` };
}

function ScaleLabel({ labelRef, center, label, seconds, thisGame = false }: ScaleLabelProps) {
  return (
    <p
      ref={labelRef}
      className={cn("gazette-finish-scale-label", thisGame && "is-this-game")}
      style={labelStyle(center)}
    >
      {label} <span className="gazette-finish-scale-time">{formatElapsedSeconds(seconds)}</span>
    </p>
  );
}

function percent(fraction: number): string {
  return `${fraction * 100}%`;
}

function ScaleTrack({
  positions,
  trackRef,
}: {
  positions: ScaleValues;
  trackRef: Ref<HTMLDivElement>;
}) {
  return (
    <div ref={trackRef} className="gazette-finish-scale-track" aria-hidden="true">
      <span className="gazette-finish-scale-line" />
      {SCALE_TICKS.map((tick) => (
        <span key={tick} className="gazette-finish-scale-tick" style={{ left: percent(tick) }} />
      ))}
      <span className="gazette-finish-scale-dot" style={{ left: percent(positions.yourAverage) }} />
      <span className="gazette-finish-scale-dot" style={{ left: percent(positions.everyone) }} />
      <span
        className="gazette-finish-scale-dot is-this-game"
        style={{ left: percent(positions.thisGame) }}
      />
    </div>
  );
}

// This game above the line, the two averages under it; the dots and ticks are drawing only.
export function FinishTimeScale({ times }: { times: ScaleValues }) {
  const { t } = useUiText();
  const [thisGame, yourAverage, everyone] = scalePositions([
    times.thisGame,
    times.yourAverage,
    times.everyone,
  ]);
  const positions = { thisGame, yourAverage, everyone };
  const layout = useScaleLabelLayout(positions);
  const centers = layout.centers;
  return (
    <div className="gazette-finish-scale">
      <div className="gazette-finish-scale-row">
        <ScaleLabel
          labelRef={layout.thisGameRef}
          center={centers === null ? null : centers.thisGame}
          label={t("done.thisGame")}
          seconds={times.thisGame}
          thisGame
        />
      </div>
      <ScaleTrack positions={positions} trackRef={layout.trackRef} />
      <div className="gazette-finish-scale-row">
        <ScaleLabel
          labelRef={layout.yourAverageRef}
          center={centers === null ? null : centers.yourAverage}
          label={t("done.yourAvgShort")}
          seconds={times.yourAverage}
        />
        <ScaleLabel
          labelRef={layout.everyoneRef}
          center={centers === null ? null : centers.everyone}
          label={t("done.allAvgShort")}
          seconds={times.everyone}
        />
      </div>
    </div>
  );
}
