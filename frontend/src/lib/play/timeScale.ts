// The longest time stands short of the right end, so its dot and label have room.
const SCALE_HEADROOM = 1.12;

// Unlabelled ticks at the quarters of the line.
export const SCALE_TICKS = [0, 0.25, 0.5, 0.75] as const;

// One value for each time on the scale: seconds, a fraction of the line, or a label center in px.
export type ScaleValues = {
  thisGame: number;
  yourAverage: number;
  everyone: number;
};

// Fractions of the line, zero on the left.
export function scalePositions(seconds: readonly number[]): number[] {
  const longest = Math.max(...seconds);
  if (!(longest > 0)) {
    throw new Error(`time scale needs a positive time, got ${seconds.join(", ")}`);
  }
  if (seconds.some((value) => value < 0)) {
    throw new Error(`time scale got a negative time: ${seconds.join(", ")}`);
  }
  const scaleEnd = SCALE_HEADROOM * longest;
  return seconds.map((value) => value / scaleEnd);
}

export type ScaleLabel = {
  position: number;
  width: number;
};

type PlacedLabel = { position: number; center: number; width: number };

// Label centers in px. One label is kept inside the scale; a pair is also kept apart by gap.
export function placeScaleLabels(
  labels: readonly ScaleLabel[],
  scaleWidth: number,
  gap: number,
): number[] {
  const placed = labels.map((label) => ({
    position: label.position,
    center: centerInside(label.position * scaleWidth, label.width, scaleWidth),
    width: label.width,
  }));
  if (placed.length === 1) {
    return [placed[0].center];
  }
  if (placed.length !== 2) {
    throw new Error(`scale labels are placed alone or in a pair, got ${placed.length}`);
  }
  return separatePair(placed[0], placed[1], scaleWidth, gap);
}

function centerInside(center: number, width: number, scaleWidth: number): number {
  return Math.min(Math.max(center, width / 2), scaleWidth - width / 2);
}

// Left and right follow the dots, not the centers kept inside the scale: at an edge a wide
// label moves in further than a narrow one and would pass it. On one point the first is on the
// left. The centers come back in the order of the labels.
function separatePair(
  first: PlacedLabel,
  second: PlacedLabel,
  scaleWidth: number,
  gap: number,
): number[] {
  if (second.position < first.position) {
    return pairCenters(second, first, scaleWidth, gap).reverse();
  }
  return pairCenters(first, second, scaleWidth, gap);
}

// Both move away from the middle between them by the same amount; one that meets an edge
// stops there and the other moves on. Labels wider together than the scale end at both edges.
function pairCenters(
  left: PlacedLabel,
  right: PlacedLabel,
  scaleWidth: number,
  gap: number,
): number[] {
  const spacing = (left.width + right.width) / 2 + gap;
  if (right.center - left.center >= spacing) {
    return [left.center, right.center];
  }
  const leftMin = left.width / 2;
  const rightMax = scaleWidth - right.width / 2;
  const middle = (left.center + right.center) / 2;
  const leftCenter = middle - spacing / 2;
  const rightCenter = middle + spacing / 2;
  if (leftCenter < leftMin) {
    return [leftMin, Math.min(leftMin + spacing, rightMax)];
  }
  if (rightCenter > rightMax) {
    return [Math.max(rightMax - spacing, leftMin), rightMax];
  }
  return [leftCenter, rightCenter];
}
