/**
 * ciudad/sampleTile.ts — A deterministic stand-in for one real city tile.
 *
 * The real data is the CDMX LiDAR project: 12,414 Overture footprints along
 * Paseo de la Reforma, each with a height measured off INEGI's 1.5 m LiDAR
 * surface, packed as 77 tiles of ~50 KB (3.9 MB in all) under
 * `public/data/city/` and decoded by `city/tileLoader.ts`. This module exists
 * for when that data is not reachable — the index fetch fails, a test runs
 * under Node, a Storybook has no network — and produces something with the same
 * shape (`ParsedTile`) so every consumer downstream is indifferent to which one
 * it got.
 *
 * Everything derives from a seeded PRNG, so the same seed always yields the
 * same skyline and a visual regression can diff against it.
 */
import type { Building, ParsedTile } from "~/components/city/tileLoader";

export const SAMPLE_SEED = 0x1d4c;
/** Roughly what a dense Reforma tile holds. */
export const SAMPLE_TARGET = 300;

/** Mulberry32 — 32-bit state, good enough distribution, four lines long. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box–Muller, one sample. */
const gaussian = (rnd: () => number): number => {
  const u = Math.max(rnd(), 1e-12);
  const v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

const TILE_M = 500;
const GRID_M = 3;
const GRID_W = 167;
/** Reforma runs ~100° from north through this stretch; matches index.json. */
const HEADING_DEG = 100;
const GROUND = 2233.9;
const AVENUE_HALF_WIDTH = 30;
const MAX_HEIGHT = 240;

/** Shoelace area of a closed ring stored as [x0,y0, x1,y1, …]. */
const ringArea = (ring: number[]): number => {
  let s = 0;
  const n = ring.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    s += ring[i * 2] * ring[j * 2 + 1] - ring[j * 2] * ring[i * 2 + 1];
  }
  return Math.abs(s) / 2;
};

interface Lot {
  /** along-avenue centre, metres from the tile centre */
  t: number;
  /** perpendicular offset from the avenue axis; sign is the side */
  d: number;
  width: number;
  depth: number;
  /** 0 for the frontage row, growing away from the avenue */
  row: number;
}

/**
 * Lots on both sides of the avenue: a frontage row, then three more rows
 * behind it, then four rows of smaller neighbourhood blocks further out.
 */
function layoutLots(rnd: () => number): Lot[] {
  const lots: Lot[] = [];
  const rows = [
    { depth: [22, 34], count: 4 },
    { depth: [14, 22], count: 4 },
  ];
  for (const side of [-1, 1]) {
    let d = AVENUE_HALF_WIDTH + 4;
    let row = 0;
    for (const band of rows) {
      for (let k = 0; k < band.count; k++) {
        const depth = band.depth[0] + rnd() * (band.depth[1] - band.depth[0]);
        const centre = d + depth / 2;
        let t = -TILE_M / 2 - 10;
        while (t < TILE_M / 2 + 10) {
          const width = 12 + rnd() * 16;
          // Cross streets: a gap every so often instead of a lot.
          if (rnd() < 0.12) {
            t += 10 + rnd() * 6;
            continue;
          }
          lots.push({ t: t + width / 2, d: side * centre, width, depth, row });
          t += width + 1.5;
        }
        d += depth + 6 + rnd() * 4;
        row++;
      }
    }
  }
  return lots;
}

/** Heights are log-normal around 12 m; the frontage grows towers. */
function pickHeight(rnd: () => number, row: number): number {
  if (row <= 1 && rnd() < 0.14) {
    return Math.round(60 + Math.pow(rnd(), 1.6) * (MAX_HEIGHT - 60));
  }
  const h = Math.exp(Math.log(12) + 0.5 * gaussian(rnd));
  return Math.round(Math.min(45, Math.max(3, h)) * 10) / 10;
}

export function generateSampleTile(
  seed = SAMPLE_SEED,
  target = SAMPLE_TARGET,
): ParsedTile {
  const rnd = mulberry32(seed);
  const h = (HEADING_DEG * Math.PI) / 180;
  // Along-avenue (u) and across (v) unit vectors in (east, north).
  const ux = Math.sin(h);
  const uy = Math.cos(h);
  const vx = -uy;
  const vy = ux;
  const cx = TILE_M / 2;
  const cy = -TILE_M / 2;

  const lots = layoutLots(rnd);

  // Fisher–Yates with the same PRNG, so trimming to the target drops lots
  // evenly along the avenue rather than lopping off one end.
  for (let i = lots.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [lots[i], lots[j]] = [lots[j], lots[i]];
  }

  const buildings: Building[] = [];
  for (const lot of lots) {
    if (buildings.length >= target) break;
    const hw = lot.width / 2 - 1;
    const hd = lot.depth / 2 - 1;
    const corner = (a: number, b: number): [number, number] => {
      const x = cx + ux * (lot.t + a) + vx * (lot.d + b);
      const y = cy + uy * (lot.t + a) + vy * (lot.d + b);
      return [
        Math.min(TILE_M, Math.max(0, x)),
        Math.min(0, Math.max(-TILE_M, y)),
      ];
    };
    // Counter-clockwise rectangle; one in five gets an L-shaped notch.
    const pts: Array<[number, number]> = [
      corner(-hw, -hd),
      corner(hw, -hd),
      corner(hw, hd),
      corner(-hw, hd),
    ];
    if (rnd() < 0.2 && hw > 5 && hd > 5) {
      const nx = hw * (0.35 + rnd() * 0.3);
      const ny = hd * (0.35 + rnd() * 0.3);
      pts.splice(
        2,
        1,
        corner(hw, hd - ny),
        corner(hw - nx, hd - ny),
        corner(hw - nx, hd),
      );
    }
    const ring = pts.flat();
    const area = ringArea(ring);
    if (area < 20) continue;
    const height = pickHeight(rnd, lot.row);
    buildings.push({
      n: pts.length,
      b: GROUND + (rnd() - 0.5) * 2,
      h: height,
      a: Math.round(area),
      c: lot.row <= 1 ? "commercial" : "residential",
      t: null,
      ring: new Float32Array(ring),
    });
  }

  // A gently undulating ground, ±1.5 m, so the terrain wire reads as a surface.
  const cells = GRID_W * GRID_W;
  const heights = new Float32Array(cells);
  let zMin = Infinity;
  let zMax = -Infinity;
  for (let r = 0; r < GRID_W; r++) {
    for (let c = 0; c < GRID_W; c++) {
      const z =
        GROUND +
        Math.sin(c * 0.045) * 0.8 +
        Math.cos(r * 0.03 + 1) * 0.7 +
        (rnd() - 0.5) * 0.2;
      heights[r * GRID_W + c] = z;
      if (z < zMin) zMin = z;
      if (z > zMax) zMax = z;
    }
  }

  return {
    tx: 0,
    ty: 0,
    // Same projected origin as index.json, so a sample tile can sit in the
    // real tile grid if both ever draw together.
    x0: 478500,
    y1: 2150000,
    tile: TILE_M,
    grid: GRID_M,
    gw: GRID_W,
    heights,
    zMin,
    zMax,
    buildings,
  };
}
