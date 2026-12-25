/**
 * ciudad/copy.ts — The prototype's own strings.
 *
 * Everything about Alberto comes from the CMS through the route loader (see
 * siteData.ts); only the instrument readout and the station labels live here,
 * in Spanish, as the concept was written.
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

/** The four stops along the corridor. */
export const STATIONS: readonly Station[] = [
  { id: "ahora", index: "01", label: "Ahora", title: "Now" },
  { id: "trayectoria", index: "02", label: "Trayectoria", title: "Trajectory" },
  { id: "proyectos", index: "03", label: "Proyectos", title: "Projects" },
  { id: "contacto", index: "04", label: "Contacto", title: "Get in touch" },
];
