import { describe, expect, it } from "vitest";
import {
  FLAG,
  ROAD_MAJOR,
  ROAD_WALK,
  buildNetwork,
  decodeRoads,
  hasFlag,
  sampleEdge,
  type RawEdge,
  type RoadsHeader,
} from "./roads";

/** The baker's payload, for a header and edges given in world metres. */
const encode = (
  header: RoadsHeader,
  edges: Array<{
    a: number;
    b: number;
    cls: number;
    flags: number;
    pts: number[][];
  }>,
): Uint8Array => {
  const points = edges.reduce((n, e) => n + e.pts.length, 0);
  const buf = new Uint8Array(edges.length * 8 + points * 6);
  const view = new DataView(buf.buffer);
  const [bx0, by0, bx1, by1] = header.bbox;
  let p = edges.length * 8;
  edges.forEach((e, i) => {
    view.setUint16(i * 8, e.a, true);
    view.setUint16(i * 8 + 2, e.b, true);
    view.setUint8(i * 8 + 4, e.cls);
    view.setUint8(i * 8 + 5, e.flags);
    view.setUint16(i * 8 + 6, e.pts.length, true);
    for (const [x, y, z] of e.pts) {
      const qx = Math.round(
        ((x - header.origin[0] - bx0) * 65535) / (bx1 - bx0),
      );
      const qy = Math.round(
        ((y - header.origin[1] - by0) * 65535) / (by1 - by0),
      );
      view.setUint16(p, qx, true);
      view.setUint16(p + 2, qy, true);
      view.setInt16(p + 4, Math.round((z - header.ground) * 10), true);
      p += 6;
    }
  });
  return buf;
};

const header: RoadsHeader = {
  v: 1,
  crs: "EPSG:6369",
  origin: [1000, 2000],
  ground: 2200,
  bbox: [-100, -100, 900, 400],
  nodes: 3,
  edges: 2,
  points: 5,
  classes: ["major", "minor", "walk", "cycle"],
  flags: FLAG,
  km: { major: 0.3, walk: 0.1 },
  source: "test",
};

describe("decodeRoads", () => {
  const payload = encode(header, [
    // a straight 300 m avenue east of the origin, one-way, on a bridge
    {
      a: 0,
      b: 1,
      cls: ROAD_MAJOR,
      flags: FLAG.oneway | FLAG.bridge,
      pts: [
        [1000, 2000, 2210],
        [1150, 2000, 2212],
        [1300, 2000, 2214],
      ],
    },
    // a footpath turning north from its end
    {
      a: 1,
      b: 2,
      cls: ROAD_WALK,
      flags: 0,
      pts: [
        [1300, 2000, 2214],
        [1300, 2100, 2214],
      ],
    },
  ]);

  it("lands the edges in scene metres, from the flight's own origin and ground", () => {
    const net = decodeRoads(header, payload, [1000, 2000], 2200);
    expect(net.edges).toHaveLength(2);
    const [avenue, path] = net.edges;
    expect(avenue.pts[0]).toBeCloseTo(0, 1);
    expect(avenue.pts[1]).toBeCloseTo(0, 1);
    expect(avenue.pts[2]).toBeCloseTo(10, 1);
    expect(avenue.pts[6]).toBeCloseTo(300, 1);
    expect(avenue.length).toBeCloseTo(300, 0);
    expect(path.length).toBeCloseTo(100, 0);
    expect(hasFlag(avenue, FLAG.oneway)).toBe(true);
    expect(hasFlag(avenue, FLAG.bridge)).toBe(true);
    expect(hasFlag(path, FLAG.oneway)).toBe(false);
    expect(net.km.major).toBe(0.3);
  });

  it("shifts by the difference when the scene's origin or datum differs", () => {
    const net = decodeRoads(header, payload, [1100, 2050], 2205);
    expect(net.edges[0].pts[0]).toBeCloseTo(-100, 1);
    expect(net.edges[0].pts[1]).toBeCloseTo(-50, 1);
    expect(net.edges[0].pts[2]).toBeCloseTo(5, 1);
  });

  it("indexes which edges meet at each node", () => {
    const net = decodeRoads(header, payload, [1000, 2000], 2200);
    expect([...net.incident[0]]).toEqual([0]);
    expect([...net.incident[1]].sort()).toEqual([0, 1]);
    expect([...net.incident[2]]).toEqual([1]);
  });

  it("refuses a payload whose length does not match its header", () => {
    expect(() =>
      decodeRoads(header, payload.subarray(0, payload.length - 6), [0, 0], 0),
    ).toThrow(/payload/);
  });
});

describe("sampleEdge", () => {
  const bent: RawEdge = {
    a: 0,
    b: 1,
    cls: ROAD_MAJOR,
    flags: 0,
    // east 100 m, then north 100 m, climbing 2 m on the second leg
    pts: new Float32Array([0, 0, 0, 100, 0, 0, 100, 100, 2]),
  };
  const net = buildNetwork(2, [bent]);
  const out = new Float32Array(5);

  it("interpolates position and heading along the segment it is on", () => {
    sampleEdge(net.edges[0], 50, 0, out);
    expect([...out]).toEqual([50, 0, 0, 1, 0]);
    const seg = sampleEdge(net.edges[0], 150, 0, out);
    expect(seg).toBe(1);
    expect(out[0]).toBeCloseTo(100);
    expect(out[1]).toBeCloseTo(50);
    expect(out[2]).toBeCloseTo(1);
    expect(out[3]).toBeCloseTo(0);
    expect(out[4]).toBeCloseTo(1);
  });

  it("walks back from a stale hint and clamps past the ends", () => {
    expect(sampleEdge(net.edges[0], 20, 1, out)).toBe(0);
    expect(out[0]).toBeCloseTo(20);
    sampleEdge(net.edges[0], 500, 0, out);
    expect(out[0]).toBeCloseTo(100);
    expect(out[1]).toBeCloseTo(100);
    sampleEdge(net.edges[0], -5, 1, out);
    expect(out[0]).toBeCloseTo(0);
    expect(out[1]).toBeCloseTo(0);
  });
});
