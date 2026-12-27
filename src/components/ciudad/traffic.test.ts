import { describe, expect, it } from "vitest";
import {
  FLAG,
  ROAD_MAJOR,
  ROAD_MINOR,
  ROAD_WALK,
  buildNetwork,
  type RawEdge,
} from "./roads";
import {
  KIND_BUS,
  KIND_CAR,
  KIND_CYCLIST,
  KIND_PERSON,
  PERSON_HEIGHT,
  allowed,
  setLive,
  startTable,
  nextEdge,
  plannedCounts,
  seededRng,
  spawnTraffic,
  stepTraffic,
  writePositions,
  type Kind,
} from "./traffic";

const edge = (
  a: number,
  b: number,
  cls: RawEdge["cls"],
  flags: number,
  pts: number[],
): RawEdge => ({ a, b, cls, flags, pts: new Float32Array(pts) });

/**
 * A T junction: a one-way avenue running east through node 1, a minor
 * street leaving north from node 1, and a footpath off node 2.
 *
 *          3
 *          |  (minor, two-way)
 *   0 ───► 1 ───► 2 ─── 4 (footpath)
 */
const net = buildNetwork(
  5,
  [
    edge(0, 1, ROAD_MAJOR, FLAG.oneway | FLAG.bus, [0, 0, 0, 100, 0, 0]),
    edge(1, 2, ROAD_MAJOR, FLAG.oneway | FLAG.bus, [100, 0, 0, 200, 0, 0]),
    edge(1, 3, ROAD_MINOR, 0, [100, 0, 0, 100, 80, 0]),
    edge(2, 4, ROAD_WALK, 0, [200, 0, 0, 260, 0, 0]),
  ],
  { major: 0.2, minor: 0.08, walk: 0.06, cycle: 0 },
);

describe("allowed", () => {
  it("keeps cars off footpaths and off the wrong way of a one-way street", () => {
    expect(allowed(net.edges[0], 1, KIND_CAR)).toBe(true);
    expect(allowed(net.edges[0], -1, KIND_CAR)).toBe(false);
    expect(allowed(net.edges[3], 1, KIND_CAR)).toBe(false);
    expect(allowed(net.edges[2], -1, KIND_CAR)).toBe(true);
  });
  it("lets people walk anything with a sidewalk, either way", () => {
    expect(allowed(net.edges[0], -1, KIND_PERSON)).toBe(true);
    expect(allowed(net.edges[3], -1, KIND_PERSON)).toBe(true);
    const motorway = { ...net.edges[0], flags: FLAG.nofoot };
    expect(allowed(motorway, 1, KIND_PERSON)).toBe(false);
  });
  it("keeps buses to their routes and cyclists off avenues", () => {
    expect(allowed(net.edges[0], 1, KIND_BUS)).toBe(true);
    expect(allowed(net.edges[2], 1, KIND_BUS)).toBe(false);
    expect(allowed(net.edges[0], 1, KIND_CYCLIST)).toBe(false);
    expect(allowed(net.edges[2], 1, KIND_CYCLIST)).toBe(true);
  });
});

describe("nextEdge", () => {
  it("mostly carries a car straight on through the junction", () => {
    const rng = seededRng(7);
    let straight = 0;
    for (let n = 0; n < 200; n++) {
      const next = nextEdge(net, 0, 1, KIND_CAR, rng);
      expect(next).not.toBeNull();
      if (next![0] === 1) straight++;
      else expect(next).toEqual([2, 1]);
    }
    expect(straight).toBeGreaterThan(160);
  });
  it("turns a person at the end of the footpath back the way they came", () => {
    expect(nextEdge(net, 3, 1, KIND_PERSON, seededRng(1))).toBeNull();
  });
  it("never sends a car back up a one-way avenue", () => {
    const rng = seededRng(3);
    for (let n = 0; n < 50; n++) {
      const next = nextEdge(net, 2, -1, KIND_CAR, rng);
      expect(next).toEqual([1, 1]);
    }
  });
});

describe("spawnTraffic and stepTraffic", () => {
  const counts: Record<Kind, number> = {
    [KIND_CAR]: 20,
    [KIND_BUS]: 2,
    [KIND_PERSON]: 10,
    [KIND_CYCLIST]: 3,
  };

  it("places every agent on an edge it may use, vehicles first", () => {
    const tr = spawnTraffic(net, counts, seededRng(11));
    expect(tr.count).toBe(35);
    expect(tr.vehicles).toBe(25);
    expect(tr.people).toBe(10);
    for (let i = 0; i < tr.count; i++) {
      expect(
        allowed(net.edges[tr.edge[i]], tr.dir[i], tr.kind[i] as Kind),
      ).toBe(true);
      expect(tr.s[i]).toBeLessThanOrEqual(net.edges[tr.edge[i]].length);
      if (i < tr.vehicles) expect(tr.kind[i]).not.toBe(KIND_PERSON);
      else expect(tr.kind[i]).toBe(KIND_PERSON);
    }
  });

  it("moves agents and keeps them on allowed edges across many junctions", () => {
    const rng = seededRng(5);
    const tr = spawnTraffic(net, counts, rng);
    const before = Float32Array.from(tr.s);
    stepTraffic(net, tr, 1, rng);
    let moved = 0;
    for (let i = 0; i < tr.count; i++) {
      if (tr.s[i] !== before[i]) moved++;
      expect(
        allowed(net.edges[tr.edge[i]], tr.dir[i], tr.kind[i] as Kind),
      ).toBe(true);
    }
    expect(moved).toBe(tr.count);
    for (let n = 0; n < 600; n++) stepTraffic(net, tr, 0.5, rng);
    for (let i = 0; i < tr.count; i++) {
      const e = net.edges[tr.edge[i]];
      expect(tr.s[i]).toBeGreaterThanOrEqual(0);
      expect(tr.s[i]).toBeLessThanOrEqual(e.length);
      expect(allowed(e, tr.dir[i], tr.kind[i] as Kind)).toBe(true);
    }
  });

  it("writes a streak behind each vehicle and a standing stroke per person, off the centreline", () => {
    const one: Record<Kind, number> = {
      [KIND_CAR]: 1,
      [KIND_BUS]: 0,
      [KIND_PERSON]: 1,
      [KIND_CYCLIST]: 0,
    };
    const tr = spawnTraffic(net, one, seededRng(2));
    const streaks = new Float32Array(tr.vehicles * 6);
    const points = new Float32Array(tr.people * 6);
    writePositions(net, tr, streaks, points);
    const [tx, ty, , hx, hy] = streaks;
    expect(Math.hypot(hx - tx, hy - ty)).toBeCloseTo(12, 3);
    // the car sits in a lane, not on the painted centreline
    const e = net.edges[tr.edge[0]];
    const onAvenue = e.cls === ROAD_MAJOR;
    if (onAvenue) expect(Math.abs(hy)).toBeGreaterThan(0.5);
    expect(points[2]).toBeGreaterThan(0);
    expect(points[3]).toBe(points[0]);
    expect(points[4]).toBe(points[1]);
    expect(points[5] - points[2]).toBeCloseTo(PERSON_HEIGHT, 5);
  });

  it("plans counts from the network's kilometres and bus route length, scaled", () => {
    const planned = plannedCounts(net);
    expect(planned[KIND_CAR]).toBe(Math.round(0.2 * 150 + 0.08 * 28));
    expect(planned[KIND_BUS]).toBe(Math.round(200 / 200));
    expect(planned[KIND_PERSON]).toBe(
      Math.round(0.06 * 60 + 0.08 * 16 + 0.2 * 12),
    );
    const thin = plannedCounts(net, 0.5);
    expect(thin[KIND_CAR]).toBe(Math.round(0.5 * (0.2 * 150 + 0.08 * 28)));
  });
});

describe("startTable and setLive", () => {
  it("lists only edges the kind may use, with climbing cumulative weights, once per network", () => {
    for (const kind of [
      KIND_CAR,
      KIND_BUS,
      KIND_PERSON,
      KIND_CYCLIST,
    ] as const) {
      const t = startTable(net, kind);
      expect(t.edges.length).toBe(t.cum.length);
      expect(t.edges.length).toBeGreaterThan(0);
      for (let i = 0; i < t.edges.length; i++) {
        const e = net.edges[t.edges[i]];
        expect(allowed(e, 1, kind) || allowed(e, -1, kind)).toBe(true);
        if (i > 0) expect(t.cum[i]).toBeGreaterThan(t.cum[i - 1]);
      }
      expect(t.total).toBeCloseTo(t.cum[t.cum.length - 1], 6);
    }
    expect(startTable(net, KIND_CAR)).toBe(startTable(net, KIND_CAR));
  });

  it("moves and writes only the live share after setLive", () => {
    const rng = seededRng(7);
    const tr = spawnTraffic(
      net,
      { [KIND_CAR]: 20, [KIND_BUS]: 4, [KIND_PERSON]: 10, [KIND_CYCLIST]: 0 },
      rng,
    );
    expect(tr.liveVehicles).toBe(24);
    expect(tr.livePeople).toBe(10);
    setLive(tr, 0.5);
    expect(tr.liveVehicles).toBe(12);
    expect(tr.livePeople).toBe(5);
    const before = Float32Array.from(tr.s);
    stepTraffic(net, tr, 0.5, rng);
    let moved = 0;
    for (let i = 0; i < tr.count; i++) if (tr.s[i] !== before[i]) moved++;
    expect(moved).toBe(17);
    const streaks = new Float32Array(tr.vehicles * 6).fill(NaN);
    const people = new Float32Array(tr.people * 6).fill(NaN);
    writePositions(net, tr, streaks, people);
    expect(Number.isNaN(streaks[12 * 6 - 1])).toBe(false);
    expect(Number.isNaN(streaks[12 * 6])).toBe(true);
    expect(Number.isNaN(people[5 * 6 - 1])).toBe(false);
    expect(Number.isNaN(people[5 * 6])).toBe(true);
    setLive(tr, 1);
    expect(tr.liveVehicles).toBe(24);
  });

  it("spreads the buses through the vehicles, so a prefix keeps them", () => {
    const tr = spawnTraffic(
      net,
      { [KIND_CAR]: 40, [KIND_BUS]: 8, [KIND_PERSON]: 0, [KIND_CYCLIST]: 0 },
      seededRng(3),
    );
    const firstHalf = tr.kind.subarray(0, 24).filter((k) => k === KIND_BUS);
    expect(firstHalf.length).toBeGreaterThan(0);
    expect(firstHalf.length).toBeLessThan(8);
  });
});
