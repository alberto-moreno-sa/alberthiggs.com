/**
 * ciudad/stationContent.ts — How the site's data is dealt out to the
 * stations.
 *
 * Pure selectors over `SiteData`, so what each station shows is decided in
 * one testable place and the components only lay it out.
 */
import type {
  Experience,
  PersonalInfo,
  ResolvedProject,
} from "~/lib/contentful";
import { slugify } from "~/lib/slugify";

/** The slug of the project this hero is flying over. It goes first. */
export const FLYOVER_PROJECT_SLUG = "cdmx-lidar";

/** The role still running: the first whose period has no end date. */
export const currentRole = (
  experience: readonly Experience[],
): Experience | undefined =>
  experience.find((e) => /present/i.test(e.period)) ?? experience[0];

/** Everything but the current role, in CMS order (newest first). */
export const pastRoles = (experience: readonly Experience[]): Experience[] => {
  const current = currentRole(experience);
  return experience.filter((e) => e !== current);
};

/**
 * Projects for station 04: the flyover project, then the other featured ones
 * in CMS order, then the rest. Returns new arrays; the input is untouched.
 */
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

/**
 * Hero stats: entries missing a value or label are
 * dropped and the row is capped at four, past which the columns get too
 * narrow to read on a phone.
 */
export const heroStats = (
  personal: PersonalInfo,
): { value: string; label: string }[] =>
  personal.heroStats
    .filter((s) => s?.value?.trim() && s?.label?.trim())
    .slice(0, 4);

/** "Alejandra Torres" → "AT", as the testimonial cards do without an avatar. */
export const initials = (name: string): string =>
  name
    .split(" ")
    .map((n) => n[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** Where a company's site is pictured, if the CMS has it (routes/asset.*). */
export const sitePicture = (e: Experience): string | undefined =>
  e.imageUrl ? `/asset/experience/${slugify(e.company)}` : undefined;

/** Host only, for link labels; the href keeps the full URL. */
export const displayHost = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  }
};
