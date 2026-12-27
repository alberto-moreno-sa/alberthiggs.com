import { describe, expect, it } from "vitest";
import { cameraPose, type FlightPath, type Vec2 } from "./corridor";
import { orbitPose } from "./viewer";
import {
  LANDMARKS,
  formatHeight,
  formatPublished,
  matchLandmark,
  nearestStation,
  ringCentroid,
  yawToward,
} from "./landmarks";

describe("matchLandmark", () => {
  it("finds a tower by Overture's name when the height agrees", () => {
    expect(matchLandmark({ t: "Torre Mayor", h: 221.7 })?.id).toBe(
      "torre-mayor",
    );
    expect(matchLandmark({ t: "HSBC", h: 131.9 })?.published).toBe(131);
  });

  it("ignores a namesake that is nowhere near the published height", () => {
    expect(matchLandmark({ t: "Torre Reforma", h: 110.7 })).toBeUndefined();
    expect(matchLandmark({ t: "Torre Reforma", h: 236.1 })?.id).toBe(
      "torre-reforma",
    );
  });

  it("ignores unnamed buildings", () => {
    expect(matchLandmark({ h: 240 })).toBeUndefined();
    expect(matchLandmark({ t: null, h: 240 })).toBeUndefined();
  });

  it("keeps ids unique", () => {
    expect(new Set(LANDMARKS.map((l) => l.id)).size).toBe(LANDMARKS.length);
  });
});

describe("nearestStation", () => {
  const stations: Vec2[] = [
    [0, 0],
    [100, 0],
    [200, 0],
  ];
  it("picks the closest station index", () => {
    expect(nearestStation(10, 5, stations)).toBe(0);
    expect(nearestStation(140, -30, stations)).toBe(1);
    expect(nearestStation(500, 0, stations)).toBe(2);
  });
});

describe("yawToward", () => {
  const path: FlightPath = {
    ground: 2234,
    heading: 90,
    stations: Array.from({ length: 11 }, (_, i) => [1000 + i * 100, 5000]),
  };

  it("swings the camera to the far side of its target from the point", () => {
    const t = 0.5;
    const pose = cameraPose(t, path, path.stations[0]);
    // A tower 500 m south of the look-ahead target.
    const tower: Vec2 = [
      pose.target[0] + path.stations[0][0],
      pose.target[1] + path.stations[0][1] - 500,
    ];
    const turned = orbitPose(pose, yawToward(t, tower, path), 0, 1);
    const dx = turned.position[0] - turned.target[0];
    const dy = turned.position[1] - turned.target[1];
    expect(dy).toBeGreaterThan(0);
    expect(Math.abs(dx)).toBeLessThan(1e-6);
  });

  it("is zero when the point is already straight ahead", () => {
    const t = 0.3;
    const pose = cameraPose(t, path, path.stations[0]);
    const vx = pose.position[0] - pose.target[0];
    const vy = pose.position[1] - pose.target[1];
    const ahead: Vec2 = [
      pose.target[0] + path.stations[0][0] - vx,
      pose.target[1] + path.stations[0][1] - vy,
    ];
    expect(Math.abs(yawToward(t, ahead, path))).toBeLessThan(1e-9);
  });
});

describe("ringCentroid and formatHeight", () => {
  it("averages the ring and prints metres", () => {
    expect(
      ringCentroid(new Float32Array([0, 0, 10, 0, 10, -10, 0, -10])),
    ).toEqual([5, -5]);
    expect(formatHeight(221.74)).toBe("221.7 m");
    expect(formatHeight(236.1)).toBe("236.1 m");
    expect(formatPublished(246)).toBe("246 m");
    expect(formatPublished(163.7)).toBe("163.7 m");
  });
});
