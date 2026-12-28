/**
 * ciudad/copy.ts — The page's own strings.
 *
 * Everything about Alberto comes from the CMS through the route loader (see
 * siteData.ts); only the instrument readout and the station labels live here.
 * The viewer frame in Projects reads its figures from REFORMA; its story is
 * the project card's own, from the CMS.
 */

export const HUD_LINES = [
  "REFORMA CORRIDOR · CDMX · 19.4270° N, 99.1676° W",
  "12,414 BUILDINGS · PUBLIC LIDAR + OPEN FOOTPRINTS",
  "3.9 MB · 50 KB / TILE",
] as const;

export interface Station {
  id: string;
  index: string;
  label: string;
  title: string;
}

/** The id of the taco's station: its section is also where the camera holds. */
export const TACO_STATION_ID = "taco";

/**
 * The seven stops along the corridor, in order: who I am, what I
 * do now, where I have been, what I have made — with the city itself in a
 * frame, as the first project's live proof — how I build (the taco), who
 * vouches, and how to reach me.
 */
export const STATIONS: readonly Station[] = [
  { id: "sobre-mi", index: "01", label: "About", title: "About Me" },
  { id: "ahora", index: "02", label: "Now", title: "Now" },
  { id: "trayectoria", index: "03", label: "Trajectory", title: "Trajectory" },
  { id: "proyectos", index: "04", label: "Projects", title: "Projects" },
  { id: TACO_STATION_ID, index: "05", label: "Taco", title: "Build Your Taco" },
  {
    id: "testimonios",
    index: "06",
    label: "Testimonials",
    title: "Testimonials",
  },
  { id: "contacto", index: "07", label: "Contact", title: "Get in touch" },
];

/**
 * The figures under the viewer frame in station 04. No intro goes with them:
 * the project card above the frame tells that story from the CMS.
 */
export const REFORMA = {
  stats: [
    { value: "12,414", label: "buildings" },
    { value: "99.5%", label: "heights measured" },
    { value: "3.9 MB", label: "whole city" },
    { value: "1.8 km", label: "flight line" },
  ],
  fullViewer: "Open full screen →",
} as const;
