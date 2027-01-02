import type {
  Experience,
  PersonalInfo,
  ResolvedProject,
} from "~/lib/contentful";
import { slugify } from "~/lib/slugify";

export const FLYOVER_PROJECT_SLUG = "cdmx-lidar";

export const currentRole = (
  experience: readonly Experience[],
): Experience | undefined =>
  experience.find((e) => /present/i.test(e.period)) ?? experience[0];

export const pastRoles = (experience: readonly Experience[]): Experience[] => {
  const current = currentRole(experience);
  return experience.filter((e) => e !== current);
};

/** The flyover project first, then the featured ones, then the rest. */
export const orderProjects = (
  projects: readonly ResolvedProject[],
): { featured: ResolvedProject[]; more: ResolvedProject[] } => {
  const flyover = projects.filter((p) => p.slug === FLYOVER_PROJECT_SLUG);
  const featured = projects.filter(
    (p) => p.featured && p.slug !== FLYOVER_PROJECT_SLUG,
  );
  const more = projects.filter(
    (p) => !p.featured && p.slug !== FLYOVER_PROJECT_SLUG,
  );
  return { featured: [...flyover, ...featured], more };
};

/** Four at most: more don't fit on a phone. */
export const heroStats = (
  personal: PersonalInfo,
): { value: string; label: string }[] =>
  personal.heroStats
    .filter((s) => s?.value?.trim() && s?.label?.trim())
    .slice(0, 4);

/** "Alejandra Torres" → "AT" */
export const initials = (name: string): string =>
  name
    .split(" ")
    .map((n) => n[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

export const sitePicture = (e: Experience): string | undefined =>
  e.imageUrl ? `/asset/experience/${slugify(e.company)}` : undefined;

export const displayHost = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  }
};
