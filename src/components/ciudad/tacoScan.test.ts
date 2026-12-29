import { describe, expect, it } from "vitest";
import { TACO_COMPLETE_AT } from "~/components/taco/layers";
import {
  CITY_DIM,
  FOCUS_RAMP,
  RING_TURN,
  SCAN_X0,
  SCAN_X1,
  cityDim,
  focusRamp,
  readout,
  ringRotation,
  scanFrontier,
  scanX,
  tickPath,
  tintStyle,
} from "./tacoScan";

describe("readout", () => {
  it("prints the scan percentage and the active layer like the HUD", () => {
    expect(readout(0)).toBe("SCAN 0 % · LAYER 01 / 05");
    expect(readout(0.5)).toBe("SCAN 50 % · LAYER 03 / 05");
    expect(readout(0.62)).toBe("SCAN 62 % · LAYER 04 / 05");
    expect(readout(1)).toBe("SCAN 100 % · LAYER 05 / 05");
  });
});

describe("scanFrontier", () => {
  it("is the reveal fraction of the layer mid-reveal, else null", () => {
    expect(scanFrontier(0)).toBeNull();
    expect(scanFrontier(0.075)).toBeCloseTo(0.5, 9);
    expect(scanFrontier(0.15)).toBeNull();
    expect(scanFrontier(0.275)).toBeCloseTo(0.5, 9);
    expect(scanFrontier(0.9)).toBeCloseTo(2 / 3, 9);
  });

  it("hides once the taco is complete", () => {
    expect(scanFrontier(TACO_COMPLETE_AT)).toBeNull();
    expect(scanFrontier(1)).toBeNull();
  });

  it("maps the frontier across the bed", () => {
    expect(scanX(0)).toBe(SCAN_X0);
    expect(scanX(1)).toBe(SCAN_X1);
    expect(scanX(0.5)).toBe(200);
  });
});

describe("tintStyle", () => {
  it("holds a layer hidden, low, clipped and cold before its threshold", () => {
    expect(tintStyle(0.1, 0.2)).toEqual({
      opacity: 0,
      transform: "translateY(20px)",
      clipPath: "inset(-20px 100% -20px -20px)",
      filter: "sepia(1) hue-rotate(150deg) saturate(2.2) brightness(1.7)",
    });
  });

  it("draws it left to right, warming as it settles", () => {
    expect(tintStyle(0.275, 0.2)).toEqual({
      opacity: 1,
      transform: "translateY(10px)",
      clipPath: "inset(-20px 50% -20px -20px)",
      filter: "sepia(0.5) hue-rotate(75deg) saturate(1.6) brightness(1.35)",
    });
  });

  it("is exactly the drawing's settled style once arrived", () => {
    expect(tintStyle(0.5, 0.2)).toEqual({
      opacity: 1,
      transform: "translateY(0px)",
    });
    expect(tintStyle(1, 0.8)).toEqual({
      opacity: 1,
      transform: "translateY(0px)",
    });
  });
});

describe("focusRamp", () => {
  it("eases the city dim in over the first tenth and out over the last", () => {
    expect(focusRamp(0)).toBe(0);
    expect(focusRamp(FOCUS_RAMP / 4)).toBeCloseTo(0.15625, 9);
    expect(focusRamp(FOCUS_RAMP / 2)).toBeCloseTo(0.5, 9);
    expect(focusRamp(FOCUS_RAMP)).toBe(1);
    expect(focusRamp(0.5)).toBe(1);
    expect(focusRamp(1 - FOCUS_RAMP / 2)).toBeCloseTo(0.5, 9);
    expect(focusRamp(1)).toBe(0);
  });

  it("takes most of the city's line opacity at full focus", () => {
    expect(CITY_DIM).toBe(0.62);
    expect(cityDim(0)).toBe(1);
    expect(cityDim(1)).toBeCloseTo(0.38, 9);
    expect(cityDim(0.5)).toBeCloseTo(0.69, 9);
  });
});

describe("ring", () => {
  it("turns a sixth of a circle over the track", () => {
    expect(RING_TURN).toBe(60);
    expect(ringRotation(0)).toBe(0);
    expect(ringRotation(0.5)).toBe(30);
    expect(ringRotation(1)).toBe(60);
  });

  it("has a tick every five degrees, longer every thirty and ninety", () => {
    const d = tickPath();
    expect(d.split("M").length - 1).toBe(72);
    expect(d.startsWith("M200 30L200 16")).toBe(true);
    const px = (v: number) => String(Math.round(v * 100) / 100);
    const tick = (deg: number, r: number) => {
      const t = (deg * Math.PI) / 180;
      return `M${px(200 + Math.sin(t) * r)} ${px(200 - Math.cos(t) * r)}L${px(200 + Math.sin(t) * 184)} ${px(200 - Math.cos(t) * 184)}`;
    };
    expect(d).toContain(tick(30, 176));
    expect(d).toContain(tick(5, 180));
    expect(d).toContain(tick(270, 170));
    expect(d).not.toContain(tick(30, 180));
  });
});
