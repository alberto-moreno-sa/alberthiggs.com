/**
 * ciudad/copy.ts — The prototype's own strings.
 *
 * Everything about Alberto comes from the CMS through the route loader (see
 * siteData.ts); only the instrument readout and the station labels live here,
 * in Spanish, as the concept was written. The viewer frame in Proyectos
 * carries the home's "Reforma in 3D" figures, word for word, so the two
 * never drift; its story is the project card's own, from the CMS.
 */

export const HUD_LINES = [
  "CORREDOR REFORMA · CDMX · 19.4270° N, 99.1676° W",
  "12,414 EDIFICIOS · LIDAR PÚBLICO + HUELLAS ABIERTAS",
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
 * The five stops along the corridor, in page order: what I do now, how I
 * build (the taco), where I have been, what I have made — with the city
 * itself in a frame, as the first project's live proof — and how to reach
 * me. Someone who only reads the first two screens leaves with the present
 * and the way of working; the record and the demo come after.
 */
export const STATIONS: readonly Station[] = [
  { id: "ahora", index: "01", label: "Ahora", title: "Now" },
  { id: TACO_STATION_ID, index: "02", label: "Taco", title: "Build Your Taco" },
  { id: "trayectoria", index: "03", label: "Trayectoria", title: "Trajectory" },
  { id: "proyectos", index: "04", label: "Proyectos", title: "Projects" },
  { id: "contacto", index: "05", label: "Contacto", title: "Get in touch" },
];

/**
 * The viewer frame in station 04: the home's figures (components/Survey.tsx),
 * as they read there. The home's intro is not repeated: the project card
 * above the frame tells that story from the CMS.
 */
export const REFORMA = {
  stats: [
    { value: "12,414", label: "buildings" },
    { value: "99.5%", label: "heights measured" },
    { value: "3.9 MB", label: "whole city" },
    { value: "4.4 km", label: "flight line" },
  ],
  fullViewer: "Open full screen →",
} as const;
