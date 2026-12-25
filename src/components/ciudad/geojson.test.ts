import { describe, expect, it } from "vitest";
import { HERO_COORDS, formatCoords, formatMetres, heroPoint } from "./geojson";

describe("heroPoint", () => {
  it("is a GeoJSON Point feature at the Reforma corridor", () => {
    const f = heroPoint();
    expect(f.type).toBe("Feature");
    expect(f.geometry.type).toBe("Point");
    // GeoJSON is [longitude, latitude] — the reverse of how people say it.
    expect(f.geometry.coordinates).toEqual([HERO_COORDS.lon, HERO_COORDS.lat]);
    expect(f.geometry.coordinates[0]).toBeCloseTo(-99.1676, 4);
    expect(f.geometry.coordinates[1]).toBeCloseTo(19.427, 4);
  });

  it("carries the four properties the fallback card shows", () => {
    const { properties } = heroPoint();
    expect(properties).toEqual({
      name: "Alberto Moreno",
      role: "Senior Software Engineer, Design Systems & Applied AI",
      buildings_measured: 12414,
      city_size_mb: 3.9,
    });
  });

  it("takes the name and role the loader returned", () => {
    const { properties } = heroPoint({ name: "A. M.", role: "Engineer" });
    expect(properties.name).toBe("A. M.");
    expect(properties.role).toBe("Engineer");
    expect(properties.buildings_measured).toBe(12414);
  });

  it("round-trips through JSON unchanged", () => {
    const f = heroPoint();
    expect(JSON.parse(JSON.stringify(f))).toEqual(f);
  });
});

describe("formatCoords", () => {
  it("prints hemisphere letters instead of signs, to four decimals", () => {
    expect(formatCoords(19.427, -99.1676)).toBe("19.4270° N, 99.1676° W");
    expect(formatCoords(-33.8688, 151.2093)).toBe("33.8688° S, 151.2093° E");
  });
});

describe("formatMetres", () => {
  it("groups thousands with spaces and rounds to whole metres", () => {
    expect(formatMetres(2148735)).toBe("2 148 735");
    expect(formatMetres(479157.5)).toBe("479 158");
    expect(formatMetres(42)).toBe("42");
  });
});
