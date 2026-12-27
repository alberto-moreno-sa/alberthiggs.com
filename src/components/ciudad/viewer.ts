/**
 * ciudad/viewer.ts — The maths of station 04's viewer.
 *
 * Inside the frame the camera that flies the page can be taken by hand: the
 * flight's pose for a point on the line is orbited around its own target
 * (`orbitPose`), the playhead walks the line in real time (`advancePlayhead`)
 * and the stage veil opens over the frame (`holePolygon`). Pure functions, no
 * DOM or three.js, so the canvas, the station and vitest agree on every
 * number.
 */
import { CAMERA, stationIndex, type Pose, type Vec3 } from "./corridor";

export interface ViewerState {
  /** the frame is on screen and owns the camera */
  active: boolean;
  /** 0–1 along the flight line */
  t: number;
  /** radians around the target, positive counter-clockwise seen from above */
  yaw: number;
  /** radians added to the rig's elevation above the target */
  pitch: number;
  /** magnification: 1 is the flight's distance, 2 half of it */
  zoom: number;
  playing: boolean;
  /** the visitor has seeked, played or orbited: the scroll no longer drives t */
  touched: boolean;
}

/**
 * Radians the viewer tilts the flight's camera down by when it takes it: the
 * flight looks from above the roofline; the viewer drops a little under it,
 * so the towers rise past the camera, and comes closer (VIEWER_ZOOM).
 */
export const VIEWER_PITCH = -0.04;

/** Magnification the viewer opens at: inside the city, under the towers. */
export const VIEWER_ZOOM = 1.6;

export const INITIAL_VIEWER: ViewerState = {
  active: false,
  t: 0,
  yaw: 0,
  pitch: VIEWER_PITCH,
  zoom: VIEWER_ZOOM,
  playing: false,
  touched: false,
};

/** Limits of the hand-held camera. */
export const ORBIT = {
  /** elevation over the target, radians: never under the roofline's edge */
  minElevation: 0.06,
  /** nor straight down, where the wire reads as a map */
  maxElevation: 1.32,
  minZoom: 0.5,
  maxZoom: 3,
  /** radians per CSS pixel dragged */
  yawPerPx: 0.005,
  pitchPerPx: 0.004,
} as const;

/** Seconds the playhead takes for the whole corridor: 50 stations, 4.4 km. */
export const PLAY_SECONDS = 36;

const clamp = (v: number, lo: number, hi: number): number =>
  Math.min(hi, Math.max(lo, v));

export const clamp01 = (v: number): number => clamp(v, 0, 1);

export const clampZoom = (zoom: number): number =>
  clamp(zoom, ORBIT.minZoom, ORBIT.maxZoom);

/** The rig's own elevation (corridor.ts), which `pitch` adds to. */
const BASE_ELEVATION = Math.atan2(
  CAMERA.up - CAMERA.targetZ,
  Math.hypot(CAMERA.back + CAMERA.ahead, CAMERA.side),
);

/**
 * Keep `pitch` where `orbitPose` can honour it, so a drag past a limit does
 * not wind up slack that the next drag has to unwind first.
 */
export const clampPitch = (pitch: number): number =>
  clamp(
    pitch,
    ORBIT.minElevation - BASE_ELEVATION,
    ORBIT.maxElevation - BASE_ELEVATION,
  );

/**
 * The flight's pose, turned by `yaw` around its target, tilted by `pitch`
 * and brought `zoom` times closer. The target never moves, so whatever the
 * visitor does the view stays on the avenue.
 */
export const orbitPose = (
  pose: Pose,
  yaw: number,
  pitch: number,
  zoom: number,
): Pose => {
  const [tx, ty, tz] = pose.target;
  const vx = pose.position[0] - tx;
  const vy = pose.position[1] - ty;
  const vz = pose.position[2] - tz;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const rx = vx * c - vy * s;
  const ry = vx * s + vy * c;
  const horizontal = Math.hypot(rx, ry);
  const distance = Math.hypot(horizontal, vz) / clampZoom(zoom);
  const elevation = clamp(
    Math.atan2(vz, horizontal) + pitch,
    ORBIT.minElevation,
    ORBIT.maxElevation,
  );
  const ux = horizontal > 0 ? rx / horizontal : 1;
  const uy = horizontal > 0 ? ry / horizontal : 0;
  const h = Math.cos(elevation) * distance;
  const position: Vec3 = [
    tx + ux * h,
    ty + uy * h,
    tz + Math.sin(elevation) * distance,
  ];
  return { position, target: pose.target };
};

/** Where the playhead is `dt` seconds later; it stops at the end of the line. */
export const advancePlayhead = (
  t: number,
  dt: number,
): { t: number; playing: boolean } => {
  const next = t + dt / PLAY_SECONDS;
  return next >= 1 ? { t: 1, playing: false } : { t: next, playing: true };
};

/** Pinch: the distance between two fingers scales the zoom they started at. */
export const pinchZoom = (
  zoom: number,
  startDistance: number,
  distance: number,
): number =>
  startDistance > 0 ? clampZoom(zoom * (distance / startDistance)) : zoom;

/** The flight station nearest `t`, as the HUD counts them: "23 / 49". */
export const playheadLabel = (t: number, count: number): string =>
  `${String(stationIndex(t, count)).padStart(2, "0")} / ${count - 1}`;

/** Zoom as the frame prints it: "1.0×", "2.5×". */
export const zoomLabel = (zoom: number): string => `${zoom.toFixed(1)}×`;

/**
 * A `clip-path` that paints the veil everywhere but inside the frame: the
 * viewport's outline, then the frame's, joined through the origin and filled
 * even-odd. Coordinates are viewport pixels, as `getBoundingClientRect` gives
 * them, which is what a fixed veil uses.
 */
export const holePolygon = (
  left: number,
  top: number,
  right: number,
  bottom: number,
): string => {
  const px = (v: number) => `${Math.round(v * 10) / 10}px`;
  const l = px(left);
  const t = px(top);
  const r = px(right);
  const b = px(bottom);
  return `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${l} ${t}, ${l} ${b}, ${r} ${b}, ${r} ${t}, ${l} ${t})`;
};
