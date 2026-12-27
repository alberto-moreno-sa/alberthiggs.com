/**
 * ciudad/copy.ts — The prototype's own strings.
 *
 * Everything about Alberto comes from the CMS through the route loader (see
 * siteData.ts); only the instrument readout and the station labels live here,
 * in Spanish, as the concept was written. Station 04 also carries the home's
 * "Reforma in 3D" copy and figures, word for word, so the two never drift.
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

/** The id of the viewer's station: its frame opens the veil over the city. */
export const REFORMA_STATION_ID = "reforma";

/** The six stops along the corridor, in page order. */
export const STATIONS: readonly Station[] = [
  { id: "ahora", index: "01", label: "Ahora", title: "Now" },
  { id: "trayectoria", index: "02", label: "Trayectoria", title: "Trajectory" },
  { id: "proyectos", index: "03", label: "Proyectos", title: "Projects" },
  {
    id: REFORMA_STATION_ID,
    index: "04",
    label: "Reforma",
    title: "Reforma in 3D",
  },
  { id: TACO_STATION_ID, index: "05", label: "Taco", title: "Build Your Taco" },
  { id: "contacto", index: "06", label: "Contacto", title: "Get in touch" },
];

/** Station 04: the home's section (components/Survey.tsx), as it reads there. */
export const REFORMA = {
  intro:
    "Building footprints are widely available; their heights are not — only 7% of the buildings along Reforma carry one. So I measured them: every footprint is rasterised against INEGI's 1.5 m LiDAR surface and terrain models, giving a height for 99.5% of them. The towers come out within a few metres of their published figures. The viewer streams the city as 50 KB tiles through a memory-bounded LRU cache while the timeline flies the corridor.",
  stats: [
    { value: "12,414", label: "buildings" },
    { value: "99.5%", label: "heights measured" },
    { value: "3.9 MB", label: "whole city" },
    { value: "4.4 km", label: "flight line" },
  ],
  fullViewer: "Open full screen →",
} as const;
