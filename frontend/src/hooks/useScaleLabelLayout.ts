import { useLayoutEffect, useRef, useState } from "react";

import { placeScaleLabels, type ScaleValues } from "@/lib/play/timeScale";

// The smallest space between the two labels under the line.
const LABEL_GAP_REM = 0.75;

type ScaleElements = {
  track: HTMLElement;
  thisGame: HTMLElement;
  yourAverage: HTMLElement;
  everyone: HTMLElement;
};

function rootFontSizePx(): number {
  const fontSize = getComputedStyle(document.documentElement).fontSize;
  const sizePx = Number.parseFloat(fontSize);
  if (!(sizePx > 0)) {
    throw new Error(`root font size is not a length: "${fontSize}"`);
  }
  return sizePx;
}

function widthOf(element: HTMLElement): number {
  return element.getBoundingClientRect().width;
}

function labelCenters(positions: ScaleValues, elements: ScaleElements): ScaleValues {
  const scaleWidth = widthOf(elements.track);
  const gap = LABEL_GAP_REM * rootFontSizePx();
  const [thisGame] = placeScaleLabels(
    [{ position: positions.thisGame, width: widthOf(elements.thisGame) }],
    scaleWidth,
    gap,
  );
  const [yourAverage, everyone] = placeScaleLabels(
    [
      { position: positions.yourAverage, width: widthOf(elements.yourAverage) },
      { position: positions.everyone, width: widthOf(elements.everyone) },
    ],
    scaleWidth,
    gap,
  );
  return { thisGame, yourAverage, everyone };
}

function sameCenters(current: ScaleValues | null, next: ScaleValues): boolean {
  return (
    current !== null &&
    current.thisGame === next.thisGame &&
    current.yourAverage === next.yourAverage &&
    current.everyone === next.everyone
  );
}

function requireElement<T extends HTMLElement>(element: T | null, name: string): T {
  if (element === null) {
    throw new Error(`time scale ${name} is not mounted`);
  }
  return element;
}

// Label centers on the scale, measured after each render and whenever the scale or a label
// changes width. null until the first measure, which runs before the first paint.
export function useScaleLabelLayout(positions: ScaleValues) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const thisGameRef = useRef<HTMLParagraphElement | null>(null);
  const yourAverageRef = useRef<HTMLParagraphElement | null>(null);
  const everyoneRef = useRef<HTMLParagraphElement | null>(null);
  const [centers, setCenters] = useState<ScaleValues | null>(null);
  const { thisGame, yourAverage, everyone } = positions;

  useLayoutEffect(() => {
    const elements: ScaleElements = {
      track: requireElement(trackRef.current, "line"),
      thisGame: requireElement(thisGameRef.current, "label of this game"),
      yourAverage: requireElement(yourAverageRef.current, "label of your average"),
      everyone: requireElement(everyoneRef.current, "label of everyone"),
    };
    const measure = () => {
      const next = labelCenters({ thisGame, yourAverage, everyone }, elements);
      setCenters((current) => (sameCenters(current, next) ? current : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    Object.values(elements).forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [thisGame, yourAverage, everyone]);

  return { trackRef, thisGameRef, yourAverageRef, everyoneRef, centers };
}
