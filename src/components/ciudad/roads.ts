/**
 * ciudad/roads.ts — The corridor's streets, decoded from `roads.bin`.
 *
 * `scripts/bake-roads.py` cuts the OpenStreetMap ways inside the tile grid
 * into a graph of edges between junctions and sets each vertex on the LiDAR
 * ground. This module reads that file into scene metres (the first flight
 * station at the origin, z above the flight's ground reference), builds the
 * node→edges index the traffic needs to turn corners, and samples a point
 * and heading at any distance along an edge. Pure; the fetch is the only
 * I/O and lives at the bottom.
 *
 * Wire layout, as the baker writes it (little-endian):
 *   uint32        header length
 *   <headerLen>   UTF-8 JSON header (RoadsHeader)
 *   <rest>        gzip: E × {u16 a, u16 b, u8 cls, u8 flags, u16 n},
 *                 then P × {u16 x, u16 y, i16 z}
 */
import type { Vec2 } from "./corridor";

export const ROADS_URL = "/data/city/roads.bin";

/** Edge classes, in the baker's order. */
export const ROAD_MAJOR = 0;
export const ROAD_MINOR = 1;
export const ROAD_WALK = 2;
export const ROAD_CYCLE = 3;
export type RoadClass = 0 | 1 | 2 | 3;

/** Flag bits on an edge, as the baker sets them. */
export const FLAG = {
  /** travel a→b only */
  oneway: 1,
  /** a Metrobús route runs here */
  bus: 2,
  bridge: 4,
  /** no sidewalk to walk: motorway, foot=no, or the sidewalk is mapped apart */
  nofoot: 8,
  /** a ramp */
  link: 16,
  /** a bus lane: not for cars */
  busonly: 32,
} as const;

export interface RoadsHeader {
  v: number;
  crs: string;
  origin: [number, number];
  ground: number;
  /** metres from `origin`: xmin, ymin, xmax, ymax */
  bbox: [number, number, number, number];
  nodes: number;
  edges: number;
  points: number;
  classes: string[];
  flags: Record<string, number>;
  /** kilometres per class name */
  km: Record<string, number>;
  source: string;
}

/** An edge before its lengths and index are known. */
export interface RawEdge {
  a: number;
  b: number;
  cls: RoadClass;
  flags: number;
  /** xyz triples, scene metres */
  pts: Float32Array;
}

export interface RoadEdge extends RawEdge {
  /** cumulative 2-D length at each vertex; cum[0] = 0 */
  cum: Float32Array;
  length: number;
}

export interface RoadNetwork {
  nodeCount: number;
  edges: RoadEdge[];
  /** edge indices touching each node */
  incident: Int32Array[];
  /** kilometres per class name, from the header */
  km: Record<string, number>;
}

export const hasFlag = (edge: RawEdge, flag: number): boolean =>
  (edge.flags & flag) !== 0;

/** Lengths and the node index; shared by the decoder and the tests. */
export const buildNetwork = (
  nodeCount: number,
  raw: RawEdge[],
  km: Record<string, number> = {},
): RoadNetwork => {
  const counts = new Int32Array(nodeCount);
  const edges: RoadEdge[] = raw.map((e) => {
    const n = e.pts.length / 3;
    const cum = new Float32Array(n);
    for (let i = 1; i < n; i++) {
      const dx = e.pts[i * 3] - e.pts[(i - 1) * 3];
      const dy = e.pts[i * 3 + 1] - e.pts[(i - 1) * 3 + 1];
      cum[i] = cum[i - 1] + Math.hypot(dx, dy);
    }
    counts[e.a]++;
    if (e.b !== e.a) counts[e.b]++;
    return { ...e, cum, length: cum[n - 1] };
  });
  const incident = Array.from(counts, (c) => new Int32Array(c));
  const fill = new Int32Array(nodeCount);
  edges.forEach((e, i) => {
    incident[e.a][fill[e.a]++] = i;
    if (e.b !== e.a) incident[e.b][fill[e.b]++] = i;
  });
  return { nodeCount, edges, incident, km };
};

/**
 * Decode the gunzipped payload into scene metres. `origin` and `ground` are
 * the scene's own (the flight path's), so a file baked against another
 * station or datum still lands where it should.
 */
export const decodeRoads = (
  header: RoadsHeader,
  payload: Uint8Array,
  origin: Vec2,
  ground: number,
): RoadNetwork => {
  if (header.v !== 1) throw new Error(`Unsupported roads version ${header.v}`);
  const expected = header.edges * 8 + header.points * 6;
  if (payload.byteLength !== expected)
    throw new Error(
      `roads payload: ${payload.byteLength} bytes, header says ${expected}`,
    );
  const view = new DataView(
    payload.buffer,
    payload.byteOffset,
    payload.byteLength,
  );
  const [bx0, by0, bx1, by1] = header.bbox;
  const sx = (bx1 - bx0) / 65535;
  const sy = (by1 - by0) / 65535;
  const ox = header.origin[0] - origin[0] + bx0;
  const oy = header.origin[1] - origin[1] + by0;
  const oz = header.ground - ground;

  const raw: RawEdge[] = [];
  let p = header.edges * 8;
  for (let i = 0; i < header.edges; i++) {
    const at = i * 8;
    const n = view.getUint16(at + 6, true);
    const pts = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      pts[k * 3] = ox + view.getUint16(p, true) * sx;
      pts[k * 3 + 1] = oy + view.getUint16(p + 2, true) * sy;
      pts[k * 3 + 2] = oz + view.getInt16(p + 4, true) / 10;
      p += 6;
    }
    raw.push({
      a: view.getUint16(at, true),
      b: view.getUint16(at + 2, true),
      cls: view.getUint8(at + 4) as RoadClass,
      flags: view.getUint8(at + 5),
      pts,
    });
  }
  return buildNetwork(header.nodes, raw, header.km);
};

/**
 * The point `d` metres from the edge's start, with the unit heading of its
 * segment, into `out` as [x, y, z, hx, hy]. `hint` is the segment the caller
 * was on last time; the search walks from there, so an agent that crosses
 * one vertex a frame costs one comparison. Returns the segment found.
 */
export const sampleEdge = (
  edge: RoadEdge,
  d: number,
  hint: number,
  out: Float32Array,
): number => {
  const { pts, cum } = edge;
  const last = cum.length - 2;
  let seg = Math.max(0, Math.min(last, hint));
  while (seg < last && d > cum[seg + 1]) seg++;
  while (seg > 0 && d < cum[seg]) seg--;
  const span = cum[seg + 1] - cum[seg];
  const t = span > 0 ? Math.max(0, Math.min(1, (d - cum[seg]) / span)) : 0;
  const i = seg * 3;
  const dx = pts[i + 3] - pts[i];
  const dy = pts[i + 4] - pts[i + 1];
  out[0] = pts[i] + dx * t;
  out[1] = pts[i + 1] + dy * t;
  out[2] = pts[i + 2] + (pts[i + 5] - pts[i + 2]) * t;
  const inv = span > 0 ? 1 / span : 0;
  out[3] = dx * inv;
  out[4] = dy * inv;
  return seg;
};

async function gunzip(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export const fetchRoads = async (
  url: string,
  origin: Vec2,
  ground: number,
  signal?: AbortSignal,
): Promise<RoadNetwork> => {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Failed to fetch roads: ${res.status}`);
  const buf = await res.arrayBuffer();
  const headerLen = new DataView(buf).getUint32(0, true);
  const header = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buf, 4, headerLen)),
  ) as RoadsHeader;
  const payload = await gunzip(new Uint8Array(buf, 4 + headerLen));
  return decodeRoads(header, payload, origin, ground);
};
