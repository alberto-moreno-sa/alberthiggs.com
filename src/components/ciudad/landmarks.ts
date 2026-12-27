/**
 * ciudad/landmarks.ts — The towers of Reforma the viewer names.
 *
 * The tiles carry Overture's building names, so a landmark is found in the
 * data as it streams in: a building whose name matches and whose measured
 * height is in the range of the published one (the corridor has two "Torre
 * Reforma"; only one is 236 m). The published figures are the ones the
 * project validates against, and the label prints both, so the comparison
 * the copy promises is on screen.
 */
import { cameraPose, type FlightPath, type Vec2 } from "./corridor";

export interface LandmarkDef {
  id: string;
  /** name as Overture spells it in the tiles */
  name: string;
  /** short form for the timeline */
  short: string;
  /** architectural height, metres, as published */
  published: number;
}

/** Found in the tiles: where it stands and what the LiDAR measured. */
export interface Landmark extends LandmarkDef {
  measured: number;
  /** projected metres */
  x: number;
  y: number;
  /** roof height in scene metres (above the flight's ground reference) */
  top: number;
}

/**
 * Published heights: Torre Reforma, Chapultepec Uno, Torre BBVA and Torre
 * Mayor as the city's own venue pages and the tallest-building lists give
 * them; Torre Punta Reforma, Torre Diana and Torre Libertad from the Mexico
 * City tallest-building lists; Torre HSBC from the CTBUH Skyscraper Center.
 */
export const LANDMARKS: readonly LandmarkDef[] = [
  {
    id: "torre-reforma",
    name: "Torre Reforma",
    short: "Reforma",
    published: 246,
  },
  {
    id: "chapultepec-uno",
    name: "Chapultepec Uno",
    short: "Chap. Uno",
    published: 241,
  },
  { id: "torre-bbva", name: "Torre BBVA", short: "BBVA", published: 235 },
  { id: "torre-mayor", name: "Torre Mayor", short: "Mayor", published: 225 },
  {
    id: "punta-reforma",
    name: "Torre Punta Reforma",
    short: "Punta",
    published: 163.7,
  },
  { id: "torre-diana", name: "Torre Diana", short: "Diana", published: 158 },
  {
    id: "torre-libertad",
    name: "Torre Libertad",
    short: "Libertad",
    published: 150,
  },
  { id: "hsbc", name: "HSBC", short: "HSBC", published: 131 },
];

/** A namesake has to be at least this share of the published height. */
const HEIGHT_FLOOR = 0.7;

/** The landmark a tile building is, if it is one. */
export const matchLandmark = (building: {
  t?: string | null;
  h: number;
}): LandmarkDef | undefined =>
  building.t
    ? LANDMARKS.find(
        (l) =>
          l.name === building.t && building.h >= l.published * HEIGHT_FLOOR,
      )
    : undefined;

/** The flight station nearest a point, as an index. */
export const nearestStation = (
  x: number,
  y: number,
  stations: readonly Vec2[],
): number => {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < stations.length; i++) {
    const dx = stations[i][0] - x;
    const dy = stations[i][1] - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
};

/**
 * The orbit yaw that puts `point` (projected metres) in front of the
 * camera at playhead `t`: the camera swings round its look-ahead target to
 * the side opposite the point, so a tower off the flight line is seen
 * across the target instead of out of the corner of the frame.
 */
export const yawToward = (t: number, point: Vec2, path: FlightPath): number => {
  const origin = path.stations[0];
  const pose = cameraPose(t, path, origin);
  const vx = pose.position[0] - pose.target[0];
  const vy = pose.position[1] - pose.target[1];
  const dx = pose.target[0] + origin[0] - point[0];
  const dy = pose.target[1] + origin[1] - point[1];
  const yaw = Math.atan2(dy, dx) - Math.atan2(vy, vx);
  return Math.atan2(Math.sin(yaw), Math.cos(yaw));
};

/** Centroid of a footprint ring, [x0,y0, x1,y1, …]. */
export const ringCentroid = (ring: Float32Array): Vec2 => {
  const n = ring.length / 2;
  let x = 0;
  let y = 0;
  for (let i = 0; i < n; i++) {
    x += ring[i * 2];
    y += ring[i * 2 + 1];
  }
  return [x / n, y / n];
};

/** A measured height as the labels print it: to the decimetre, as the LiDAR gives it. */
export const formatHeight = (m: number): string => `${m.toFixed(1)} m`;

/** A published height: as published, which is usually a round figure. */
export const formatPublished = (m: number): string =>
  Number.isInteger(m) ? `${m} m` : `${m.toFixed(1)} m`;

/** The id of the fixed layer where the labels live (CiudadHero's stage). */
export const LABELS_ID = "ciudad-labels";
/** Each label carries its landmark's id here, for CityCanvas to place it. */
export const LABEL_ATTR = "data-landmark";
