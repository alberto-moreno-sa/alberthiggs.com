import { describe, expect, it } from "vitest";
import { STATIONS, TACO_STATION_ID } from "./copy";

describe("STATIONS", () => {
  it("numbers the stops in page order, with unique ids", () => {
    STATIONS.forEach((s, i) => {
      expect(s.index).toBe(String(i + 1).padStart(2, "0"));
    });
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(STATIONS.length);
  });

  it("puts the taco right after the present and the projects before the contact", () => {
    const ids = STATIONS.map((s) => s.id);
    expect(ids[0]).toBe("ahora");
    expect(ids[1]).toBe(TACO_STATION_ID);
    expect(ids.indexOf("proyectos")).toBe(ids.length - 2);
    expect(ids[ids.length - 1]).toBe("contacto");
  });
});
