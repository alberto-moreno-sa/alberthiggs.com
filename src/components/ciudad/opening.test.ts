import {
  cameraPose,
  orbitPose,
  type FlightPath,
} from "@alberthiggs/ciudad-viewer";
import { describe, expect, it } from "vitest";
import { PAGE_OPENING } from "./opening";

describe("PAGE_OPENING", () => {
  it("is the very view the page opens with, before any scroll", () => {
    const path: FlightPath = {
      ground: 2230,
      heading: 225,
      stations: [
        [0, 0],
        [-26, -26],
        [-52, -52],
      ],
    };
    const page = cameraPose(0, path, [0, 0]);
    const { t, yaw, pitch, zoom } = PAGE_OPENING;
    const frame = orbitPose(cameraPose(t, path, [0, 0]), yaw, pitch, zoom);

    for (const axis of [0, 1, 2] as const) {
      expect(frame.position[axis]).toBeCloseTo(page.position[axis], 6);
      expect(frame.target[axis]).toBeCloseTo(page.target[axis], 6);
    }
  });
});
