import { describe, expect, it } from "vitest";
import type { ParsedTile } from "~/components/city/tileLoader";
import {
  BASE_ALPHA,
  KNEE,
  ROOF_GAIN,
  TOP_ALPHA_HIGH,
  TOP_ALPHA_LOW,
  buildingAt,
  buildingVolumes,
  triangleCount,
} from "./volumes";

const box = (
  x: number,
  y: number,
  size: number,
  h: number,
  b = 2240,
): ParsedTile["buildings"][number] => ({
  n: 4,
  b,
  h,
  a: size * size,
  ring: new Float32Array([x, y, x + size, y, x + size, y - size, x, y - size]),
});

const tile = (buildings: ParsedTile["buildings"]): ParsedTile => ({
  tx: 0,
  ty: 0,
  x0: 0,
  y1: 0,
  tile: 500,
  grid: 3,
  gw: 2,
  heights: new Float32Array(4),
  zMin: 2240,
  zMax: 2300,
  buildings,
});

describe("buildingVolumes", () => {
  it("writes four wall triangles an edge and n − 2 for the roof", () => {
    const low = box(10, -10, 20, 6);
    const tall = box(100, -100, 30, 240);
    const out = buildingVolumes(tile([low, tall]), 2240, 240);
    expect(triangleCount(4)).toBe(18);
    expect(out.triangles).toBe(36);
    expect(out.positions.length).toBe(36 * 9);
    expect(out.colors.length).toBe(36 * 12);
    expect(out.picks).toEqual([
      { start: 0, count: 18 },
      { start: 18, count: 18 },
    ]);
  });

  it("fades from the base to a roofline that brightens with height", () => {
    const low = box(10, -10, 20, 6);
    const tall = box(100, -100, 30, 240);
    const out = buildingVolumes(tile([low, tall]), 2240, 240);
    const alpha = (vertex: number) => out.colors[vertex * 4 + 3];
    const z = (vertex: number) => out.positions[vertex * 3 + 2];
    // first wall triangle of the low box: base, base, knee
    expect(alpha(0)).toBeCloseTo(BASE_ALPHA, 6);
    expect(alpha(1)).toBeCloseTo(BASE_ALPHA, 6);
    expect(alpha(2)).toBeGreaterThan(BASE_ALPHA);
    expect(z(2)).toBeCloseTo(6 * KNEE, 6);
    // the upper band of that edge ends at the roofline, brighter still
    const upperTop = 6 + 2;
    expect(z(upperTop)).toBeCloseTo(6, 6);
    expect(alpha(upperTop)).toBeGreaterThan(alpha(2));
    expect(alpha(upperTop)).toBeLessThan(TOP_ALPHA_LOW + 0.1);
    // the tall box's roof reaches the top of the ramp
    const tallRoofVertex = (18 + 16) * 3;
    expect(alpha(tallRoofVertex)).toBeCloseTo(
      Math.min(1, TOP_ALPHA_HIGH * ROOF_GAIN),
      6,
    );
    // and sits at the measured height above the reference ground
    expect(out.positions[tallRoofVertex * 3 + 2]).toBeCloseTo(240, 6);
  });

  it("finds a building from a triangle index", () => {
    const picks = [
      { start: 0, count: 10 },
      { start: 10, count: 14 },
      { start: 24, count: 10 },
    ];
    expect(buildingAt(picks, 0)).toBe(0);
    expect(buildingAt(picks, 9)).toBe(0);
    expect(buildingAt(picks, 10)).toBe(1);
    expect(buildingAt(picks, 33)).toBe(2);
    expect(buildingAt(picks, 34)).toBe(-1);
  });
});
