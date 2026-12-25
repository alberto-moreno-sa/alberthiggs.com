/**
 * ciudad/wireframe.ts — Buildings and ground as line segments.
 *
 * The solid viewer (city/geometry.ts) triangulates walls and roofs. This hero
 * draws only the edges: each footprint ring becomes its base ring, its roof
 * ring and one vertical per vertex, which is three segments a vertex and
 * nothing else. A whole tile is one `LineSegments` draw call, and the entire
 * corridor stays well under a million vertices.
 *
 * Pure functions over typed arrays — no three.js import — so they run under
 * Node for tests and could move to a worker without change.
 */
import type { ParsedTile } from "~/components/city/tileLoader";

export interface WireBuffers {
  /** [x,y,z] per vertex, two vertices per segment */
  positions: Float32Array;
  /** [r,g,b] per vertex, unit floats */
  colors: Float32Array;
  segments: number;
}

export type Rgb = [number, number, number];

export const hexToRgb = (hex: string): Rgb => {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Site accent; the roof of the tallest tower reaches it fully. */
export const WIRE_ACCENT: Rgb = hexToRgb("#66d9ed");
/** Where a one-storey roof sits: accent sunk most of the way into the page. */
export const WIRE_DIM: Rgb = hexToRgb("#1f5d6b");
/** Base rings and ground: barely there, so the skyline reads above them. */
export const WIRE_GROUND: Rgb = hexToRgb("#0d2a31");

const lerp = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

class WireWriter {
  readonly positions: Float32Array;
  readonly colors: Float32Array;
  private i = 0;

  constructor(segments: number) {
    this.positions = new Float32Array(segments * 6);
    this.colors = new Float32Array(segments * 6);
  }

  segment(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    c: Rgb,
  ): void {
    const p = this.positions;
    const k = this.colors;
    const i = this.i;
    p[i] = x0;
    p[i + 1] = y0;
    p[i + 2] = z0;
    p[i + 3] = x1;
    p[i + 4] = y1;
    p[i + 5] = z1;
    k[i] = c[0];
    k[i + 1] = c[1];
    k[i + 2] = c[2];
    k[i + 3] = c[0];
    k[i + 4] = c[1];
    k[i + 5] = c[2];
    this.i += 6;
  }
}

/**
 * Edges of every building in the tile, in tile-local metres with Z up.
 *
 * Colour follows measured height — the value this project recovers — on the
 * same 0.45 exponent the solid viewer uses, since the distribution is skewed:
 * median 12 m against a 240 m maximum.
 */
export function buildingEdges(
  tile: ParsedTile,
  groundRef: number,
  maxHeight: number,
): WireBuffers {
  let segments = 0;
  for (const b of tile.buildings) segments += b.n * 3;
  const w = new WireWriter(segments);

  for (const b of tile.buildings) {
    const base = b.b - groundRef;
    const top = base + b.h;
    const t = Math.pow(Math.min(1, b.h / maxHeight), 0.45);
    const edge = lerp(WIRE_DIM, WIRE_ACCENT, 0.3 + 0.7 * t);
    const n = b.n;
    // Base ring first, then verticals, then the roof ring, so a consumer can
    // address each class of edge by offset.
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      w.segment(
        b.ring[i * 2],
        b.ring[i * 2 + 1],
        base,
        b.ring[j * 2],
        b.ring[j * 2 + 1],
        base,
        WIRE_GROUND,
      );
    }
    for (let i = 0; i < n; i++) {
      const x = b.ring[i * 2];
      const y = b.ring[i * 2 + 1];
      w.segment(x, y, base, x, y, top, edge);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      w.segment(
        b.ring[i * 2],
        b.ring[i * 2 + 1],
        top,
        b.ring[j * 2],
        b.ring[j * 2 + 1],
        top,
        edge,
      );
    }
  }

  return { positions: w.positions, colors: w.colors, segments };
}

/**
 * The LiDAR ground as a sparse wire grid: every `stride`-th post, rows and
 * columns. At stride 12 a tile is 14×14 posts and ~360 segments.
 */
export function terrainWire(
  tile: ParsedTile,
  groundRef: number,
  stride: number,
): WireBuffers {
  const { gw, grid, heights } = tile;
  const posts = Math.floor((gw - 1) / stride) + 1;
  const segments = 2 * posts * (posts - 1);
  const w = new WireWriter(segments);

  const at = (r: number, c: number): [number, number, number] => {
    const sr = Math.min(r * stride, gw - 1);
    const sc = Math.min(c * stride, gw - 1);
    return [sc * grid, -sr * grid, heights[sr * gw + sc] - groundRef];
  };

  for (let r = 0; r < posts; r++) {
    for (let c = 0; c < posts - 1; c++) {
      const a = at(r, c);
      const b = at(r, c + 1);
      w.segment(a[0], a[1], a[2], b[0], b[1], b[2], WIRE_GROUND);
    }
  }
  for (let c = 0; c < posts; c++) {
    for (let r = 0; r < posts - 1; r++) {
      const a = at(r, c);
      const b = at(r + 1, c);
      w.segment(a[0], a[1], a[2], b[0], b[1], b[2], WIRE_GROUND);
    }
  }

  return { positions: w.positions, colors: w.colors, segments };
}
