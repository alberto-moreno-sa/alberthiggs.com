/**
 * ciudad/copy.ts — Every string the hero shows, in one place.
 *
 * The hero copy mirrors what the live site serves from Contentful today; the
 * HUD and station labels are the prototype's own and stay in Spanish, as the
 * concept was written.
 */

export const HERO = {
  firstName: "Alberto",
  lastName: "Moreno",
  role: "Senior Software Engineer, Design Systems & Applied AI",
  tagline:
    "13+ years building software. The last decade owning the design systems, APIs, and internal tooling other teams depend on, most recently an AI-driven design-to-code platform.",
  stats: [
    { value: "13+", label: "Years Building Software" },
    { value: "5", label: "Companies" },
    { value: "2M+", label: "Users Served" },
  ],
} as const;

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
  body: string;
}

/** The four stops along the corridor, each one viewport tall. */
export const STATIONS: readonly Station[] = [
  {
    id: "ahora",
    index: "01",
    label: "Ahora",
    title: "What I'm building now",
    body: "Placeholder — the current role, the design-to-code platform, and the one thing I'm learning this quarter.",
  },
  {
    id: "trayectoria",
    index: "02",
    label: "Trayectoria",
    title: "Thirteen years, five companies",
    body: "Placeholder — the experience timeline, one row per company, with the metric that mattered at each.",
  },
  {
    id: "proyectos",
    index: "03",
    label: "Proyectos",
    title: "Selected work",
    body: "Placeholder — three project cards, starting with this one: the city you are flying over.",
  },
  {
    id: "contacto",
    index: "04",
    label: "Contacto",
    title: "Get in touch",
    body: "Placeholder — email, GitHub, LinkedIn, and the résumé link.",
  },
];
