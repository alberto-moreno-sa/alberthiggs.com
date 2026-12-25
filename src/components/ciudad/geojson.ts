/**
 * ciudad/geojson.ts — The hero, as a point on the map.
 *
 * This is what the page falls back to when it cannot (or should not) draw the
 * city: `prefers-reduced-motion`, no WebGL, or no JavaScript at all. It is also
 * what the server renders, so the HTML always carries the same facts the canvas
 * animates — name, role, and the two numbers the project is about.
 */

export interface HeroPointProperties {
  name: string;
  role: string;
  buildings_measured: number;
  city_size_mb: number;
}

export interface HeroPoint {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: HeroPointProperties;
}

/** Paseo de la Reforma at the Ángel de la Independencia. */
export const HERO_COORDS = { lat: 19.427, lon: -99.1676 } as const;

/** Defaults match the CMS today; the page passes what the loader returned. */
export const heroPoint = (
  who: Partial<Pick<HeroPointProperties, "name" | "role">> = {},
): HeroPoint => ({
  type: "Feature",
  geometry: {
    type: "Point",
    // GeoJSON order is [lon, lat] — RFC 7946 §3.1.1.
    coordinates: [HERO_COORDS.lon, HERO_COORDS.lat],
  },
  properties: {
    name: who.name ?? "Alberto Moreno",
    role: who.role ?? "Senior Software Engineer, Design Systems & Applied AI",
    buildings_measured: 12414,
    city_size_mb: 3.9,
  },
});

/** `19.4270° N, 99.1676° W` — hemisphere letters rather than signs. */
export const formatCoords = (lat: number, lon: number): string => {
  const ns = lat < 0 ? "S" : "N";
  const ew = lon < 0 ? "W" : "E";
  return `${Math.abs(lat).toFixed(4)}° ${ns}, ${Math.abs(lon).toFixed(4)}° ${ew}`;
};

/** `2 148 735` — projected metres grouped by thousands, for the HUD. */
export const formatMetres = (v: number): string =>
  String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
