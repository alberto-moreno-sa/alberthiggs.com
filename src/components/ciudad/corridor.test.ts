import { describe, expect, it } from "vitest";
import {
  CAMERA,
  type FlightPath,
  cameraPose,
  damp,
  flightProgress,
  scrollProgress,
  stationAt,
  stationIndex,
} from "./corridor";

const path: FlightPath = {
  ground: 2233.9,
  heading: 100,
  stations: [
    [479157.5, 2148735],
    [479245.2, 2148719.5],
    [479333, 2148704],
    [479420.7, 2148688.6],
  ],
};

describe("scrollProgress", () => {
  it("maps the scrollable range onto [0, 1] and clamps", () => {
    expect(scrollProgress(0, 5000, 1000)).toBe(0);
    expect(scrollProgress(2000, 5000, 1000)).toBe(0.5);
    expect(scrollProgress(4000, 5000, 1000)).toBe(1);
    expect(scrollProgress(9000, 5000, 1000)).toBe(1);
    expect(scrollProgress(-50, 5000, 1000)).toBe(0);
  });

  it("is zero when nothing can scroll", () => {
    expect(scrollProgress(0, 800, 1000)).toBe(0);
  });
});

describe("flightProgress", () => {
  // 5000 px document, 1000 px viewport: 4000 px of scroll, a 1000 px hold
  // from 2000 to 3000 that counts for a tenth, so 3100 px "walk" the line.
  const hold = { start: 2000, end: 3000, drift: 0.1 };

  it("matches scrollProgress without a hold", () => {
    for (const y of [0, 1234, 4000, 9000]) {
      expect(flightProgress(y, 5000, 1000)).toBe(scrollProgress(y, 5000, 1000));
      expect(flightProgress(y, 5000, 1000, null)).toBe(
        scrollProgress(y, 5000, 1000),
      );
    }
  });

  it("still runs 0 → 1 over the whole document", () => {
    expect(flightProgress(0, 5000, 1000, hold)).toBe(0);
    expect(flightProgress(4000, 5000, 1000, hold)).toBe(1);
    expect(flightProgress(9000, 5000, 1000, hold)).toBe(1);
  });

  it("creeps through the hold and is continuous at its edges", () => {
    const before = flightProgress(2000, 5000, 1000, hold);
    const mid = flightProgress(2500, 5000, 1000, hold);
    const after = flightProgress(3000, 5000, 1000, hold);
    expect(before).toBeCloseTo(2000 / 3100, 9);
    expect(mid).toBeCloseTo(2050 / 3100, 9);
    expect(after).toBeCloseTo(2100 / 3100, 9);
    // A tenth of the motion for the same scroll.
    expect(after - before).toBeCloseTo((before - 0) / 2 / 10, 9);
    expect(flightProgress(1999, 5000, 1000, hold)).toBeLessThan(before);
    expect(flightProgress(3001, 5000, 1000, hold)).toBeGreaterThan(after);
  });

  it("is stretched after the hold so nothing is lost", () => {
    // 3000 → 4000 covers the remaining 1000 of the 3100 walked.
    expect(flightProgress(3500, 5000, 1000, hold)).toBeCloseTo(2600 / 3100, 9);
  });

  it("ignores an empty or inverted hold, and clamps one past the end", () => {
    expect(
      flightProgress(1000, 5000, 1000, { start: 3000, end: 2000, drift: 0.1 }),
    ).toBe(0.25);
    expect(
      flightProgress(1000, 5000, 1000, { start: 2000, end: 2000, drift: 0.1 }),
    ).toBe(0.25);
    expect(
      flightProgress(4000, 5000, 1000, { start: 3500, end: 9000, drift: 0 }),
    ).toBe(1);
  });

  it("freezes the camera entirely at drift 0", () => {
    const frozen = { ...hold, drift: 0 };
    expect(flightProgress(2000, 5000, 1000, frozen)).toBe(
      flightProgress(3000, 5000, 1000, frozen),
    );
  });
});

describe("stationAt", () => {
  it("returns the first and last stations at the ends", () => {
    expect(stationAt(0, path.stations)).toEqual(path.stations[0]);
    expect(stationAt(1, path.stations)).toEqual(path.stations[3]);
  });

  it("interpolates linearly between neighbours", () => {
    const [x, y] = stationAt(0.5, path.stations);
    // 0.5 × 3 segments = 1.5 → midway between stations 1 and 2.
    expect(x).toBeCloseTo((479245.2 + 479333) / 2, 6);
    expect(y).toBeCloseTo((2148719.5 + 2148704) / 2, 6);
  });

  it("clamps outside [0, 1]", () => {
    expect(stationAt(-1, path.stations)).toEqual(path.stations[0]);
    expect(stationAt(2, path.stations)).toEqual(path.stations[3]);
  });
});

describe("stationIndex", () => {
  it("rounds to the nearest station", () => {
    expect(stationIndex(0, 50)).toBe(0);
    expect(stationIndex(1, 50)).toBe(49);
    expect(stationIndex(0.5, 50)).toBe(25);
    expect(stationIndex(0.01, 50)).toBe(0);
  });
});

describe("cameraPose", () => {
  const origin = path.stations[0];

  it("starts behind the first station, looking down the heading", () => {
    const { position, target } = cameraPose(0, path, origin);
    const h = (100 * Math.PI) / 180;
    const dx = Math.sin(h);
    const dy = Math.cos(h);
    // Camera sits CAMERA.back metres behind the station (against the
    // heading) and CAMERA.side metres to the right of it: (dy, -dx).
    expect(position[0]).toBeCloseTo(-dx * CAMERA.back + dy * CAMERA.side, 6);
    expect(position[1]).toBeCloseTo(-dy * CAMERA.back - dx * CAMERA.side, 6);
    expect(position[2]).toBeCloseTo(CAMERA.up, 6);
    // ...and looks ahead of it.
    expect(target[0]).toBeCloseTo(dx * CAMERA.ahead, 6);
    expect(target[1]).toBeCloseTo(dy * CAMERA.ahead, 6);
    expect(target[2]).toBe(CAMERA.targetZ);
  });

  it("travels east along the corridor as progress grows", () => {
    const a = cameraPose(0, path, origin);
    const b = cameraPose(0.5, path, origin);
    const c = cameraPose(1, path, origin);
    expect(b.position[0]).toBeGreaterThan(a.position[0]);
    expect(c.position[0]).toBeGreaterThan(b.position[0]);
    expect(c.target[0]).toBeGreaterThan(b.target[0]);
  });

  it("rises for the overview at the very end", () => {
    const mid = cameraPose(0.5, path, origin);
    const end = cameraPose(1, path, origin);
    expect(mid.position[2]).toBeCloseTo(CAMERA.up, 6);
    expect(end.position[2]).toBeGreaterThan(CAMERA.up);
  });
});

describe("damp", () => {
  it("moves toward the target and never overshoots", () => {
    expect(damp(0, 10, 6, 0)).toBe(0);
    const step = damp(0, 10, 6, 1 / 60);
    expect(step).toBeGreaterThan(0);
    expect(step).toBeLessThan(10);
    expect(damp(0, 10, 6, 100)).toBeCloseTo(10, 6);
    expect(damp(10, 10, 6, 0.5)).toBe(10);
  });

  it("is frame-rate independent: two half steps equal one full step", () => {
    const one = damp(0, 10, 6, 1 / 30);
    const two = damp(damp(0, 10, 6, 1 / 60), 10, 6, 1 / 60);
    expect(two).toBeCloseTo(one, 9);
  });
});
