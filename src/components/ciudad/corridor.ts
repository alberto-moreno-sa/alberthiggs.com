/**
 * ciudad/corridor.ts — Where the camera is for a given scroll position.
 *
 * The flight line comes from `public/data/city/index.json`: 50 stations about
 * 90 m apart along Paseo de la Reforma, in EPSG:6369 metres, with the heading
 * the avenue runs on. Scroll progress 0→1 walks that line end to end, except
 * through the taco's pinned stretch, where the flight all but holds (see
 * `flightProgress`). All of the maths lives here, with no DOM or three.js, so
 * it is testable and the canvas only has to copy numbers into vectors.
 */

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];

export interface FlightPath {
  /** metres above the ellipsoid the scene treats as z = 0 */
  ground: number;
  /** degrees clockwise from north */
  heading: number;
  stations: Vec2[];
}

export interface Pose {
  position: Vec3;
  target: Vec3;
}

/** Camera rig relative to the active station, in metres. */
export const CAMERA = {
  /** behind the station, against the heading */
  back: 500,
  /** off to one side so the facades read in perspective */
  side: 170,
  /** altitude for the flyover */
  up: 250,
  /** how far past the station the camera looks */
  ahead: 320,
  /** look slightly above street level, at the lower floors */
  targetZ: 50,
  /** extra altitude gained in the closing overview */
  finaleRise: 420,
} as const;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));

/** Fraction of the document scrolled, clamped to [0, 1]. */
export const scrollProgress = (
  scrollY: number,
  scrollHeight: number,
  viewportHeight: number,
): number => {
  const range = scrollHeight - viewportHeight;
  if (range <= 0) return 0;
  return Math.min(1, Math.max(0, scrollY / range));
};

/**
 * A stretch of scrollY where the flight nearly stands still: the taco's
 * pinned 150vh, where the taco is the protagonist and the city only drifts.
 */
export interface Hold {
  /** scrollY where the stretch begins */
  start: number;
  /** scrollY where it ends; at most `start` means no hold */
  end: number;
  /** how much of that scroll still moves the camera, 0 (frozen) to 1 (none) */
  drift: number;
}

/** During a hold the camera gets a tenth of the scroll: alive, not travelling. */
export const HOLD_DRIFT = 0.1;

/**
 * Scroll progress for the camera: like `scrollProgress`, but the scroll
 * inside `hold` counts only `drift` of its length, and the rest of the page
 * is stretched so the flight still ends exactly at the bottom. Continuous at
 * both edges of the hold, so the camera never jumps.
 */
export const flightProgress = (
  scrollY: number,
  scrollHeight: number,
  viewportHeight: number,
  hold?: Hold | null,
): number => {
  const range = scrollHeight - viewportHeight;
  if (range <= 0) return 0;
  const y = Math.min(range, Math.max(0, scrollY));
  if (!hold) return y / range;

  const start = Math.min(range, Math.max(0, hold.start));
  const end = Math.min(range, Math.max(start, hold.end));
  const held = end - start;
  const drift = clamp01(hold.drift);
  const effective = range - held * (1 - drift);
  if (held <= 0 || effective <= 0) return y / range;

  const walked =
    y <= start
      ? y
      : y <= end
        ? start + (y - start) * drift
        : start + held * drift + (y - end);
  return Math.min(1, Math.max(0, walked / effective));
};

/** Point on the flight line at progress t, linearly between stations. */
export const stationAt = (t: number, stations: Vec2[]): Vec2 => {
  const last = stations.length - 1;
  if (last < 1) return stations[0];
  const s = clamp01(t) * last;
  const i = Math.min(last - 1, Math.floor(s));
  const k = s - i;
  const [ax, ay] = stations[i];
  const [bx, by] = stations[i + 1];
  if (k === 0) return [ax, ay];
  if (k === 1) return [bx, by];
  return [ax + (bx - ax) * k, ay + (by - ay) * k];
};

/** Nearest station index for the HUD readout. */
export const stationIndex = (t: number, count: number): number =>
  Math.round(clamp01(t) * (count - 1));

const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/**
 * Camera position and look-at for progress t, in scene coordinates — metres
 * relative to `origin` (the first station), so vertex data never carries
 * million-metre UTM values into float32.
 */
export const cameraPose = (t: number, path: FlightPath, origin: Vec2): Pose => {
  const h = (path.heading * Math.PI) / 180;
  const dx = Math.sin(h);
  const dy = Math.cos(h);
  // Perpendicular, to the right of the heading.
  const px = dy;
  const py = -dx;

  const [sx, sy] = stationAt(t, path.stations);
  const x = sx - origin[0];
  const y = sy - origin[1];

  // The last stretch lifts into an overview of the whole corridor.
  const rise = CAMERA.finaleRise * smoothstep(0.82, 1, t);

  return {
    position: [
      x - dx * CAMERA.back + px * CAMERA.side,
      y - dy * CAMERA.back + py * CAMERA.side,
      CAMERA.up + rise,
    ],
    target: [x + dx * CAMERA.ahead, y + dy * CAMERA.ahead, CAMERA.targetZ],
  };
};

/**
 * Exponential approach: frame-rate independent damping toward `target`.
 * `lambda` is the rate — 6 reaches ~95% in half a second.
 */
export const damp = (
  current: number,
  target: number,
  lambda: number,
  dt: number,
): number => current + (target - current) * (1 - Math.exp(-lambda * dt));
