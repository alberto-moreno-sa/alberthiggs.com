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
  hint: string;
}

export const HERO_ID = "portada";

export const TACO_STATION_ID = "taco";

export const VIEWER_STATION_ID = "visor";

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
