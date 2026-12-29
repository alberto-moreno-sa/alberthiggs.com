/**
 * previews/lidar.ts — cdmx-lidar: how a building gets its height.
 *
 * The blocks around Torre Mayor as flat footprints, the way open data has
 * them; a sweep crosses, the LiDAR returns fall on the roofs, and each
 * building stands up to the height they measured. The buildings, the heights
 * and the ground are the city's own tiles, read through the package.
 */
import {
  fetchTile,
  type Building,
  type ParsedTile,
} from "@alberthiggs/ciudad-viewer";
import { INK, accent, clamp, label, ramp, stage, textWidth } from "./brush";
import type { Draw } from "./scene";

/** The tiles Torre Mayor and its surroundings fall in. */
const TILES = [
  [5, 4],
  [6, 4],
] as const;
const CENTRE = "Torre Mayor";
/** Metres around it to draw. */
const REACH = 185;
/** From here up a building is a tower: named, and drawn brighter. */
const TOWER = 100;

const LOOP = 12;
const SWEEP = { from: 1.4, to: 6.2 } as const;
const TILT = 0.42;

type Point = readonly [x: number, y: number, z: number];

interface Block {
  name: string | null;
  height: number;
  ring: readonly Point[];
  centre: Point;
  returns: readonly Point[];
}

/** Repeatable noise, so the returns fall in the same places every time. */
const noise = (seed: number) => {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

const toBlock = (
  building: Building,
  tile: ParsedTile,
  origin: Point,
  random: () => number,
): Block => {
  const z = building.b - origin[2];
  const ring: Point[] = [];
  for (let i = 0; i < building.ring.length; i += 2)
    ring.push([
      tile.x0 + building.ring[i] - origin[0],
      tile.y1 + building.ring[i + 1] - origin[1],
      z,
    ]);
  const mean = (axis: 0 | 1) =>
    ring.reduce((sum, p) => sum + p[axis], 0) / ring.length;
  const centre: Point = [mean(0), mean(1), z];
  // Between the centre and a corner is always on the roof, near enough.
  const returns = Array.from(
    { length: building.h > TOWER ? 26 : 7 },
    (): Point => {
      const corner = ring[Math.floor(random() * ring.length)];
      const k = random();
      return [
        centre[0] + (corner[0] - centre[0]) * k,
        centre[1] + (corner[1] - centre[1]) * k,
        z + building.h,
      ];
    },
  );
  return {
    name: building.t ?? null,
    height: building.h,
    ring,
    centre,
    returns,
  };
};

/** One return in every few cells of the elevation grid: ground and treetops. */
const groundOf = (
  tile: ParsedTile,
  origin: Point,
  random: () => number,
): Point[] => {
  const points: Point[] = [];
  for (let row = 0; row < tile.gw; row += 5)
    for (let col = 0; col < tile.gw; col += 5) {
      const x = tile.x0 + (col + random() * 3) * tile.grid - origin[0];
      const y = tile.y1 - (row + random() * 3) * tile.grid - origin[1];
      if (Math.hypot(x, y) < REACH)
        points.push([x, y, tile.heights[row * tile.gw + col] - origin[2]]);
    }
  return points;
};

/** Metres to pixels: turned by `angle`, seen from above at TILT. */
const camera = (w: number, h: number, angle: number) => {
  const scale = Math.min(w / 430, h / 400);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const [up, down] = [Math.cos(TILT), Math.sin(TILT)];
  return {
    scale,
    /** Where a point is across the view, in metres: what the sweep crosses. */
    across: ([x, y]: Point) => x * cos - y * sin,
    depth: ([x, y]: Point) => x * sin + y * cos,
    project: ([x, y, z]: Point, lift = 0): [number, number] => [
      w / 2 + (x * cos - y * sin) * scale,
      h * 0.8 - ((x * sin + y * cos) * down + (z + lift) * up) * scale,
    ],
  };
};
type Camera = ReturnType<typeof camera>;

const outline = (
  ctx: CanvasRenderingContext2D,
  points: readonly [number, number][],
) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
};

const drawBlock = (
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  block: Block,
  sweep: number,
  alpha: number,
) => {
  const tower = block.height > TOWER;
  const ahead = sweep - cam.across(block.centre);
  const risen = ramp(ahead, 0, 38);
  const base = block.ring.map((p) => cam.project(p));

  ctx.lineWidth = 1;
  outline(ctx, base);
  ctx.strokeStyle = accent(0.3 * alpha);
  ctx.stroke();

  if (risen > 0) {
    const roof = block.ring.map((p) => cam.project(p, block.height * risen));
    outline(ctx, roof);
    ctx.fillStyle = stage(0.55 * alpha);
    ctx.fill();
    ctx.strokeStyle = accent((tower ? 1 : 0.6) * alpha);
    ctx.stroke();
    ctx.beginPath();
    const step = Math.max(1, Math.floor(base.length / (tower ? 14 : 8)));
    for (let i = 0; i < base.length; i += step) {
      ctx.moveTo(...base[i]);
      ctx.lineTo(...roof[i]);
    }
    ctx.strokeStyle = accent((tower ? 0.5 : 0.28) * alpha);
    ctx.stroke();
  }

  // The returns land just ahead of the building standing up under them.
  if (risen < 1 || tower) {
    ctx.fillStyle = risen < 1 ? INK.text : INK.warm;
    block.returns.forEach((point, i) => {
      const landed = ramp(ahead, -46 + (i % 5) * 6, -6 + (i % 5) * 6);
      if (landed === 0) return;
      const [x, y] = cam.project(point, (1 - landed) * 110);
      ctx.globalAlpha = alpha * landed * (risen < 1 ? 0.95 : 0.45);
      ctx.fillRect(x - 0.8, y - 0.8, 1.7, 1.7);
    });
    ctx.globalAlpha = 1;
  }
};

const drawSweep = (
  ctx: CanvasRenderingContext2D,
  x: number,
  h: number,
  alpha: number,
) => {
  const glow = ctx.createLinearGradient(0, h * 0.06, 0, h * 0.97);
  glow.addColorStop(0, accent(0));
  glow.addColorStop(0.5, accent(0.75 * alpha));
  glow.addColorStop(1, accent(0));
  ctx.strokeStyle = glow;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, h * 0.06);
  ctx.lineTo(x, h * 0.97);
  ctx.stroke();
};

/** The towers' names and heights, counting up; one that would cover another waits. */
const drawNames = (
  ctx: CanvasRenderingContext2D,
  cam: Camera,
  towers: readonly Block[],
  w: number,
  sweep: number,
  alpha: number,
) => {
  const size = clamp(w * 0.0195, 9, 11.5);
  const line = size + 3;
  const placed: { x: number; y: number; width: number }[] = [];
  for (const tower of towers) {
    const risen = ramp(sweep - cam.across(tower.centre), 0, 38);
    if (risen < 0.05 || !tower.name) continue;
    const width = textWidth(tower.name, size) + 8;
    const [px, py] = cam.project(tower.centre, tower.height * risen);
    const x = clamp(px - width / 2, 4, w - width - 4);
    const y = Math.max(line * 2, py - 8);
    const covered = placed.some(
      (other) =>
        x < other.x + other.width + 4 &&
        x + width + 4 > other.x &&
        Math.abs(y - other.y) < line * 2 + 4,
    );
    if (covered) continue;
    placed.push({ x, y, width });
    ctx.globalAlpha = alpha * risen;
    ctx.fillStyle = stage(0.82);
    ctx.fillRect(x, y - line * 2 + 2, width, line * 2);
    label(ctx, tower.name, x + 4, y - line, { size, color: INK.text });
    label(ctx, `${(tower.height * risen).toFixed(1)} m`, x + 4, y - 2, {
      size,
      color: INK.accent,
    });
  }
  ctx.globalAlpha = 1;
};

export const loadLidar = async (): Promise<Draw> => {
  const tiles = await Promise.all(TILES.map(([tx, ty]) => fetchTile(tx, ty)));
  const random = noise(7);
  const near = tiles.flatMap((tile) =>
    tile.buildings.map((building) => ({ tile, building })),
  );
  const centre = near.find(({ building }) => building.t === CENTRE);
  if (!centre) throw new Error(`${CENTRE} is not in its tile`);
  const { tile, building } = centre;
  const [x, y] = toBlock(building, tile, [0, 0, 0], random).centre;
  const origin: Point = [x, y, building.b];

  const blocks = near
    .map((b) => toBlock(b.building, b.tile, origin, random))
    .filter((b) => b.height > 2 && Math.hypot(...b.centre.slice(0, 2)) < REACH);
  // Torre Mayor's own name first, then the tallest: the first ones win a place.
  const towers = blocks
    .filter((b) => b.height > TOWER)
    .sort(
      (a, b) =>
        Number(b.name === CENTRE) - Number(a.name === CENTRE) ||
        b.height - a.height,
    );
  const ground = tiles.flatMap((t) => groundOf(t, origin, random));

  return (ctx, w, h, t) => {
    const u = t % LOOP;
    const alpha = 1 - ramp(u, LOOP - 0.7, LOOP);
    const cam = camera(w, h, 0.55 + t * 0.035);
    const sweep = -215 + 430 * ramp(u, SWEEP.from, SWEEP.to);

    for (const point of ground) {
      const [gx, gy] = cam.project(point);
      ctx.fillStyle = accent((cam.across(point) < sweep ? 0.5 : 0.13) * alpha);
      ctx.fillRect(gx, gy, 1.3, 1.3);
    }
    const shown = alpha * ramp(u, 0, 1);
    for (const block of [...blocks].sort(
      (a, b) => cam.depth(b.centre) - cam.depth(a.centre),
    ))
      drawBlock(ctx, cam, block, sweep, shown);
    if (u > SWEEP.from && u < SWEEP.to)
      drawSweep(ctx, w / 2 + sweep * cam.scale, h, alpha);
    drawNames(ctx, cam, towers, w, sweep, alpha);
  };
};
