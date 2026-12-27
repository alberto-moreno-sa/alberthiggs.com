/**
 * ciudad/copy.ts — The prototype's own strings.
 *
 * Everything about Alberto comes from the CMS through the route loader (see
 * siteData.ts); only the instrument readout and the station labels live here,
 * in Spanish, as the concept was written. The viewer frame in Proyectos and
 * the home's Reforma section (components/Reforma.tsx) read the same figures
 * (REFORMA), so the two never drift; the frame's story is the project card's
 * own, from the CMS.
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
 * The seven stops along the corridor, in the home's order: who I am, what I
 * do now, where I have been, what I have made — with the city itself in a
 * frame, as the first project's live proof — how I build (the taco), who
 * vouches, and how to reach me.
 */
export const STATIONS: readonly Station[] = [
  { id: "sobre-mi", index: "01", label: "Sobre mí", title: "About Me" },
  { id: "ahora", index: "02", label: "Ahora", title: "Now" },
  { id: "trayectoria", index: "03", label: "Trayectoria", title: "Trajectory" },
  { id: "proyectos", index: "04", label: "Proyectos", title: "Projects" },
  { id: TACO_STATION_ID, index: "05", label: "Taco", title: "Build Your Taco" },
  {
    id: "testimonios",
    index: "06",
    label: "Testimonios",
    title: "Testimonials",
  },
  { id: "contacto", index: "07", label: "Contacto", title: "Get in touch" },
];

/**
 * The figures under the viewer frame, in station 04 and in the home's Reforma
 * section (components/Reforma.tsx). The home's intro is not repeated on the
 * page: the project card above the frame tells that story from the CMS.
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
