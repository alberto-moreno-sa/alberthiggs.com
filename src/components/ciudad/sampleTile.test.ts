import { describe, expect, it } from "vitest";
import {
  SAMPLE_SEED,
  SAMPLE_TARGET,
  generateSampleTile,
  mulberry32,
} from "./sampleTile";

describe("mulberry32", () => {
  it("is deterministic for a seed and uniform on [0, 1)", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seq = Array.from({ length: 1000 }, () => a());
    expect(Array.from({ length: 1000 }, () => b())).toEqual(seq);
    for (const v of seq) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
    const mean = seq.reduce((s, v) => s + v, 0) / seq.length;
    expect(mean).toBeGreaterThan(0.45);
    expect(mean).toBeLessThan(0.55);
  });

  it("differs between seeds", () => {
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
  });
});

describe("generateSampleTile", () => {
  const tile = generateSampleTile();

  it("is identical on every call with the same seed", () => {
    const again = generateSampleTile(SAMPLE_SEED);
    expect(again.buildings.length).toBe(tile.buildings.length);
    for (let i = 0; i < tile.buildings.length; i++) {
      expect(Array.from(again.buildings[i].ring)).toEqual(
        Array.from(tile.buildings[i].ring),
      );
      expect(again.buildings[i].h).toBe(tile.buildings[i].h);
    }
    expect(generateSampleTile(SAMPLE_SEED + 1).buildings[0].h).not.toBe(
      tile.buildings[0].h,
    );
  });

  it("holds about three hundred footprints", () => {
    expect(SAMPLE_TARGET).toBe(300);
    expect(tile.buildings.length).toBe(SAMPLE_TARGET);
  });

  it("matches the real tile layout: 500 m tile, 3 m grid, 167 posts", () => {
    expect(tile.tile).toBe(500);
    expect(tile.grid).toBe(3);
    expect(tile.gw).toBe(167);
    expect(tile.heights.length).toBe(167 * 167);
    expect(tile.zMin).toBeLessThanOrEqual(tile.zMax);
    for (const z of tile.heights) {
      expect(z).toBeGreaterThanOrEqual(tile.zMin);
      expect(z).toBeLessThanOrEqual(tile.zMax);
    }
  });

  it("keeps every footprint inside the tile, with y pointing north", () => {
    for (const b of tile.buildings) {
      expect(b.ring.length).toBe(b.n * 2);
      expect(b.n).toBeGreaterThanOrEqual(4);
      for (let i = 0; i < b.n; i++) {
        const x = b.ring[i * 2];
        const y = b.ring[i * 2 + 1];
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(500);
        // Real tiles store y as a negative distance south of the north edge.
        expect(y).toBeLessThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(-500);
      }
      expect(b.a).toBeGreaterThan(0);
    }
  });

  it("has plausible Mexico City heights: low median, a few towers", () => {
    const hs = tile.buildings.map((b) => b.h).sort((a, b) => a - b);
    const median = hs[Math.floor(hs.length / 2)];
    expect(hs[0]).toBeGreaterThanOrEqual(3);
    expect(median).toBeGreaterThan(6);
    expect(median).toBeLessThan(25);
    const towers = hs.filter((h) => h >= 60);
    expect(towers.length).toBeGreaterThanOrEqual(5);
    expect(towers.length).toBeLessThanOrEqual(60);
    expect(hs[hs.length - 1]).toBeLessThanOrEqual(240);
  });

  it("stands each building on the ground reference", () => {
    for (const b of tile.buildings) {
      expect(Math.abs(b.b - tile.zMin)).toBeLessThan(6);
    }
  });
});
