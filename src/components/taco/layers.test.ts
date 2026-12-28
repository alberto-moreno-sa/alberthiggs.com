import { describe, expect, it } from "vitest";
import {
  TACO_LAYERS,
  activeLayerIndex,
  layerOpacity,
  layerTranslateY,
} from "./layers";

describe("TACO_LAYERS", () => {
  it("has five layers with rising thresholds", () => {
    expect(TACO_LAYERS.map((l) => l.id)).toEqual([
      "tortilla",
      "carne",
      "cilantro",
      "salsa",
      "limon",
    ]);
    const thresholds = TACO_LAYERS.map((l) => l.threshold);
    expect(thresholds).toEqual([...thresholds].sort((a, b) => a - b));
    expect(thresholds[0]).toBe(0);
  });
});

describe("layerOpacity / layerTranslateY", () => {
  it("hides a layer before its threshold", () => {
    expect(layerOpacity(0.1, 0.2)).toBe(0);
    expect(layerTranslateY(0.1, 0.2)).toBe(20);
  });

  it("brings it in over the next 15 % of scroll", () => {
    expect(layerOpacity(0.275, 0.2)).toBeCloseTo(0.5, 6);
    expect(layerTranslateY(0.275, 0.2)).toBeCloseTo(10, 6);
    // 0.35 − 0.2 is not quite 0.15 in floating point.
    expect(layerOpacity(0.35, 0.2)).toBeCloseTo(1, 9);
    expect(layerTranslateY(0.35, 0.2)).toBeCloseTo(0, 9);
    expect(layerOpacity(1, 0.2)).toBe(1);
  });
});

describe("activeLayerIndex", () => {
  it("is the last layer whose threshold the progress has reached", () => {
    expect(activeLayerIndex(0)).toBe(0);
    expect(activeLayerIndex(0.19)).toBe(0);
    expect(activeLayerIndex(0.2)).toBe(1);
    expect(activeLayerIndex(0.5)).toBe(2);
    expect(activeLayerIndex(1)).toBe(4);
  });
});
