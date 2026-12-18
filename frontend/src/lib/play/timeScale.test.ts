import { describe, expect, it } from "vitest";

import { placeScaleLabels, scalePositions, SCALE_TICKS } from "@/lib/play/timeScale";

// A power of two keeps every center below exact in floating point.
const SCALE_WIDTH = 1024;
const GAP = 12;

function at(center: number, width: number) {
  return { position: center / SCALE_WIDTH, width };
}

describe("scalePositions", () => {
  it("puts the longest time at 1 / 1.12 and zero at the left end", () => {
    const [thisGame, yourAverage, everyone] = scalePositions([560, 280, 0]);
    expect(thisGame).toBeCloseTo(1 / 1.12, 12);
    expect(yourAverage).toBeCloseTo(0.5 / 1.12, 12);
    expect(everyone).toBe(0);
  });

  it("throws without a positive time", () => {
    expect(() => scalePositions([0, 0, 0])).toThrow("needs a positive time");
    expect(() => scalePositions([300, -1, 200])).toThrow("negative time");
  });

  it("marks the quarters of the line", () => {
    expect(SCALE_TICKS).toEqual([0, 0.25, 0.5, 0.75]);
  });
});

describe("placeScaleLabels for one label", () => {
  it("keeps a label inside the scale by half its width", () => {
    expect(placeScaleLabels([at(10, 80)], SCALE_WIDTH, GAP)).toEqual([40]);
    expect(placeScaleLabels([at(1020, 80)], SCALE_WIDTH, GAP)).toEqual([984]);
    expect(placeScaleLabels([at(500, 80)], SCALE_WIDTH, GAP)).toEqual([500]);
  });
});

describe("placeScaleLabels for a pair", () => {
  it("leaves labels that are far enough apart", () => {
    expect(placeScaleLabels([at(200, 80), at(400, 60)], SCALE_WIDTH, GAP)).toEqual([200, 400]);
  });

  it("leaves labels exactly the gap apart, and parts them equally one pixel closer", () => {
    expect(placeScaleLabels([at(200, 80), at(282, 60)], SCALE_WIDTH, GAP)).toEqual([200, 282]);
    expect(placeScaleLabels([at(200, 80), at(281, 60)], SCALE_WIDTH, GAP)).toEqual([199.5, 281.5]);
  });

  it("holds the left label at the left edge and moves the right one further", () => {
    expect(placeScaleLabels([at(30, 80), at(60, 60)], SCALE_WIDTH, GAP)).toEqual([40, 122]);
  });

  it("holds the right label at the right edge and moves the left one further", () => {
    expect(placeScaleLabels([at(980, 80), at(1000, 60)], SCALE_WIDTH, GAP)).toEqual([912, 994]);
  });

  it("parts two labels of one point symmetrically, the first on the left", () => {
    expect(placeScaleLabels([at(500, 80), at(500, 60)], SCALE_WIDTH, GAP)).toEqual([459, 541]);
  });

  it("returns the centers in the order of the labels when the second one is on the left", () => {
    expect(placeScaleLabels([at(600, 80), at(560, 60)], SCALE_WIDTH, GAP)).toEqual([621, 539]);
  });

  it("keeps the order of the dots when the edge would push a wide label past a narrow one", () => {
    expect(placeScaleLabels([at(20, 200), at(40, 40)], SCALE_WIDTH, GAP)).toEqual([100, 232]);
    expect(placeScaleLabels([at(1004, 200), at(984, 40)], SCALE_WIDTH, GAP)).toEqual([924, 792]);
  });

  it("puts labels wider together than the scale at its two edges", () => {
    expect(placeScaleLabels([at(400, 600), at(500, 500)], SCALE_WIDTH, GAP)).toEqual([300, 774]);
  });

  it("throws for more than two labels", () => {
    expect(() =>
      placeScaleLabels([at(100, 10), at(200, 10), at(300, 10)], SCALE_WIDTH, GAP),
    ).toThrow("alone or in a pair, got 3");
  });
});
