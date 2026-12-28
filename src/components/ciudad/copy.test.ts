import { describe, expect, it } from "vitest";
import { STATIONS, TACO_STATION_ID, VIEWER_STATION_ID } from "./copy";

describe("STATIONS", () => {
  it("numbers the stops in page order, with unique ids", () => {
    STATIONS.forEach((s, i) => {
      expect(s.index).toBe(String(i + 1).padStart(2, "0"));
    });
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(STATIONS.length);
  });

  it("runs who, now, record, work, the city, taco, who vouches, contact", () => {
    expect(STATIONS.map((s) => s.id)).toEqual([
      "sobre-mi",
      "ahora",
      "trayectoria",
      "proyectos",
      VIEWER_STATION_ID,
      TACO_STATION_ID,
      "testimonios",
      "contacto",
    ]);
  });
});
