/**
 * ciudad/volumes.ts — Buildings as glass, for station 04's viewer.
 *
 * The wire (wireframe.ts) is the page's look. Inside the viewer's frame the
 * same footprints also get faces: walls and roofs as one merged mesh a tile,
 * with a vertex alpha that is nearly nothing at the base and grows with the
 * measured height toward the roof. Near buildings read as volumes with
 * depth, far ones sink into the fog, and the glow sits where the measurement
 * is: on the roofline. Pure typed arrays plus three's triangulator, so a test
 * can count what it writes.
 */
import { ShapeUtils, Vector2 } from "three";
import type { ParsedTile } from "~/components/city/tileLoader";
import { WIRE_ACCENT, WIRE_DIM, type Rgb } from "./wireframe";

export interface VolumeBuffers {
  /** [x,y,z] per vertex, three vertices per triangle */
  positions: Float32Array;
  /** [r,g,b,a] per vertex */
  colors: Float32Array;
  /** triangle ranges per building, in tile order, for picking */
  picks: Array<{ start: number; count: number }>;
  triangles: number;
}

/** Vertex alpha at the foot of every wall. */
export const BASE_ALPHA = 0.012;
/** Vertex alpha at the roofline of a one-storey building… */
export const TOP_ALPHA_LOW = 0.05;
/** …and of the tallest tower. */
export const TOP_ALPHA_HIGH = 0.28;
/** Roofs are a touch denser than the walls that meet them. */
export const ROOF_GAIN = 1.2;
/**
 * Walls are two bands, split at this share of the height, with the alpha
 * at the split only KNEE_ALPHA of the way from base to roof: the body of a
 * tower stays faint and the glow gathers under the roofline, where the
 * measurement is, instead of a tall wall reading as a slab.
 */
export const KNEE = 0.62;
export const KNEE_ALPHA = 0.3;

const lerp = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Triangles for a ring of `n` edges: four a wall (two bands), and n − 2 for the roof. */
export const triangleCount = (n: number): number => n * 4 + Math.max(0, n - 2);

/**
 * Walls and roof of every building in the tile, in tile-local metres with Z
 * up, coloured like the wire and faded like glass.
 */
export function buildingVolumes(
  tile: ParsedTile,
  groundRef: number,
  maxHeight: number,
): VolumeBuffers {
  let triangles = 0;
  for (const b of tile.buildings) triangles += triangleCount(b.n);
  const positions = new Float32Array(triangles * 9);
  const colors = new Float32Array(triangles * 12);
  const picks: VolumeBuffers["picks"] = [];
  let v = 0;

  const put = (x: number, y: number, z: number, c: Rgb, a: number) => {
    positions[v * 3] = x;
    positions[v * 3 + 1] = y;
    positions[v * 3 + 2] = z;
    colors[v * 4] = c[0];
    colors[v * 4 + 1] = c[1];
    colors[v * 4 + 2] = c[2];
    colors[v * 4 + 3] = a;
    v++;
  };

  for (const b of tile.buildings) {
    const start = v / 3;
    const base = b.b - groundRef;
    const top = base + b.h;
    const t = Math.pow(Math.min(1, b.h / maxHeight), 0.45);
    const tint = lerp(WIRE_DIM, WIRE_ACCENT, 0.3 + 0.7 * t);
    const topAlpha = TOP_ALPHA_LOW + (TOP_ALPHA_HIGH - TOP_ALPHA_LOW) * t;
    const knee = base + b.h * KNEE;
    const kneeAlpha = BASE_ALPHA + (topAlpha - BASE_ALPHA) * KNEE_ALPHA;
    const n = b.n;

    const quad = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      z0: number,
      a0: number,
      z1: number,
      a1: number,
    ) => {
      put(x0, y0, z0, tint, a0);
      put(x1, y1, z0, tint, a0);
      put(x1, y1, z1, tint, a1);
      put(x0, y0, z0, tint, a0);
      put(x1, y1, z1, tint, a1);
      put(x0, y0, z1, tint, a1);
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const x0 = b.ring[i * 2];
      const y0 = b.ring[i * 2 + 1];
      const x1 = b.ring[j * 2];
      const y1 = b.ring[j * 2 + 1];
      quad(x0, y0, x1, y1, base, BASE_ALPHA, knee, kneeAlpha);
      quad(x0, y0, x1, y1, knee, kneeAlpha, top, topAlpha);
    }

    if (n >= 3) {
      const contour: Vector2[] = [];
      let signed = 0;
      for (let i = 0; i < n; i++) {
        const x = b.ring[i * 2];
        const y = b.ring[i * 2 + 1];
        contour.push(new Vector2(x, y));
        const j = (i + 1) % n;
        signed += x * b.ring[j * 2 + 1] - b.ring[j * 2] * y;
      }
      const faces = ShapeUtils.triangulateShape(contour, []);
      const flip = signed < 0;
      const roofAlpha = Math.min(1, topAlpha * ROOF_GAIN);
      for (const f of faces) {
        const [i0, i1, i2] = flip ? [f[2], f[1], f[0]] : f;
        put(contour[i0].x, contour[i0].y, top, tint, roofAlpha);
        put(contour[i1].x, contour[i1].y, top, tint, roofAlpha);
        put(contour[i2].x, contour[i2].y, top, tint, roofAlpha);
      }
    }
    picks.push({ start, count: v / 3 - start });
  }

  // Earcut can drop a degenerate triangle; hand back only what was written.
  return {
    positions: positions.subarray(0, v * 3),
    colors: colors.subarray(0, v * 4),
    picks,
    triangles: v / 3,
  };
}

/** Which building a triangle belongs to, from the pick ranges. */
export const buildingAt = (
  picks: VolumeBuffers["picks"],
  triangle: number,
): number => {
  let lo = 0;
  let hi = picks.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const p = picks[mid];
    if (triangle < p.start) hi = mid - 1;
    else if (triangle >= p.start + p.count) lo = mid + 1;
    else return mid;
  }
  return -1;
};
