import { describe, expect, it } from "vitest";
import type { ParsedTile } from "~/components/city/tileLoader";
import { generateSampleTile } from "./sampleTile";
import { buildingEdges, hexToRgb, terrainWire } from "./wireframe";

/** One 10×10 m box, 20 m tall, standing at ground 100. */
const box = (): ParsedTile => ({
  tx: 0,
  ty: 0,
  x0: 0,
  y1: 0,
  tile: 500,
  grid: 3,
  gw: 3,
  heights: new Float32Array(9).fill(100),
  zMin: 100,
  zMax: 100,
  buildings: [
    {
      n: 4,
      b: 100,
      h: 20,
      a: 100,
      ring: new Float32Array([0, 0, 10, 0, 10, -10, 0, -10]),
    },
  ],
});

describe("hexToRgb", () => {
  it("parses the accent into unit floats", () => {
    const [r, g, b] = hexToRgb("#66d9ed");
    expect(r).toBeCloseTo(0x66 / 255, 5);
    expect(g).toBeCloseTo(0xd9 / 255, 5);
    expect(b).toBeCloseTo(0xed / 255, 5);
  });
});

describe("buildingEdges", () => {
  it("emits three segments per footprint vertex: base, vertical, roof", () => {
    const w = buildingEdges(box(), 100, 240);
    expect(w.segments).toBe(12);
    // 2 vertices × 3 floats per segment.
    expect(w.positions.length).toBe(12 * 6);
    expect(w.colors.length).toBe(12 * 6);
  });

  it("places base at ground minus the reference and roof at base plus height", () => {
    const w = buildingEdges(box(), 90, 240);
    const zs = new Set<number>();
    for (let i = 2; i < w.positions.length; i += 3) zs.add(w.positions[i]);
    expect([...zs].sort((a, b) => a - b)).toEqual([10, 30]);
  });

  it("keeps the footprint's x/y and closes the ring", () => {
    const w = buildingEdges(box(), 100, 240);
    const xy: string[] = [];
    for (let i = 0; i < w.positions.length; i += 3) {
      xy.push(`${w.positions[i]},${w.positions[i + 1]}`);
    }
    for (const corner of ["0,0", "10,0", "10,-10", "0,-10"]) {
      // Each corner appears on 2 base edges, 2 roof edges and 1 vertical edge.
      expect(xy.filter((p) => p === corner).length).toBe(6);
    }
  });

  it("colours taller buildings closer to the accent", () => {
    const tall = box();
    tall.buildings[0].h = 200;
    const low = buildingEdges(box(), 100, 240);
    const high = buildingEdges(tall, 100, 240);
    // Roof segments are the last third; compare their red channel.
    const roofOffset = 8 * 6;
    expect(high.colors[roofOffset]).toBeGreaterThan(low.colors[roofOffset]);
    for (const c of high.colors) {
      expect(c).toBeGreaterThanOrEqual(0);
      expect(c).toBeLessThanOrEqual(1);
    }
  });

  it("scales to the sample tile", () => {
    const tile = generateSampleTile();
    const total = tile.buildings.reduce((s, b) => s + b.n, 0);
    const w = buildingEdges(tile, tile.zMin, 240);
    expect(w.segments).toBe(total * 3);
    expect(w.positions.length).toBe(total * 3 * 6);
  });
});

describe("terrainWire", () => {
  it("draws rows and columns through the sampled height posts", () => {
    const t = box();
    const w = terrainWire(t, 100, 1);
    // 3×3 posts → 3 rows × 2 + 3 cols × 2 = 12 segments.
    expect(w.segments).toBe(12);
    expect(w.positions.length).toBe(12 * 6);
    for (let i = 2; i < w.positions.length; i += 3) {
      expect(w.positions[i]).toBe(0);
    }
  });

  it("honours the stride and the tile's metre spacing", () => {
    const tile = generateSampleTile();
    const w = terrainWire(tile, tile.zMin, 12);
    const posts = Math.floor((tile.gw - 1) / 12) + 1;
    expect(w.segments).toBe(2 * posts * (posts - 1));
    // Last sampled post sits at (posts-1) × stride × grid metres.
    let maxX = -Infinity;
    for (let i = 0; i < w.positions.length; i += 3) {
      maxX = Math.max(maxX, w.positions[i]);
    }
    expect(maxX).toBe((posts - 1) * 12 * tile.grid);
  });
});
