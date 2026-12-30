/**
 * ciudad/copy.ts — The page's own strings.
 *
 * Everything about Alberto comes from the CMS through the route loader (see
 * siteData.ts); only the instrument readout and the station labels live here.
 * The viewer's station reads its description and figures from REFORMA.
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
  /** What is there, in a few words, for the menu. */
  hint: string;
}

/** The id of the hero: the name in the menu leads back up to it. */
export const HERO_ID = "portada";

/** The id of the taco's station: its section is also where the camera holds. */
export const TACO_STATION_ID = "taco";

/** The id of the viewer's station: /visor leads back to it. */
export const VIEWER_STATION_ID = "visor";

/**
 * The eight stops along the corridor, in order: who I am, what I
 * do now, where I have been, what I have made, the city itself in a frame,
 * how I build (the taco), who vouches, and how to reach me.
 */
export const STATIONS: readonly Station[] = [
  {
    id: "sobre-mi",
    index: "01",
    label: "About",
    title: "About Me",
    hint: "Who I am",
  },
  {
    id: "ahora",
    index: "02",
    label: "Now",
    title: "Now",
    hint: "What I do today",
  },
  {
    id: "trayectoria",
    index: "03",
    label: "Trajectory",
    title: "Trajectory",
    hint: "Where I have worked",
  },
  {
    id: "proyectos",
    index: "04",
    label: "Projects",
    title: "Projects",
    hint: "What I have built",
  },
  {
    id: VIEWER_STATION_ID,
    index: "05",
    label: "Viewer",
    title: "Explore the City",
    hint: "The city, up close",
  },
  {
    id: TACO_STATION_ID,
    index: "06",
    label: "Taco",
    title: "Build Your Taco",
    hint: "How I build software",
  },
  {
    id: "testimonios",
    index: "07",
    label: "Testimonials",
    title: "Testimonials",
    hint: "What colleagues say",
  },
  {
    id: "contacto",
    index: "08",
    label: "Contact",
    title: "Get in touch",
    hint: "Get in touch",
  },
];

/** What the viewer's station says over the frame, and the figures under it. */
export const REFORMA = {
  description:
    "The city behind this page, up close. The buildings along Paseo de la Reforma, in Mexico City, stand at the heights public LiDAR measured; the streets come from OpenStreetMap and the traffic is simulated.",
  stats: [
    { value: "12,414", label: "buildings" },
    { value: "99.5%", label: "heights measured" },
    { value: "3.9 MB", label: "whole city" },
    { value: "1.8 km", label: "flight line" },
  ],
  fullViewer: "Open full screen →",
} as const;
