import { safeContactUrl, safeHttpUrl } from "./safeUrl";

export interface PersonalInfo {
  name: string;
  title: string;
  email: string;
  phone?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  heroTagline: string;
  heroStats: { value: string; label: string }[];
  bio: string[];
  highlights: string[];
  education?: string;
  resumeUrl?: string;
}

export interface Experience {
  company: string;
  role: string;
  period: string;
  description: string;
  website?: string;
  imageUrl?: string;
  achievements: { text: string; metric: string }[];
  technologies: string[];
}

export interface Project {
  name: string;
  slug: string;
  shortDescription: string;
  longDescription: string;
  githubUrl?: string;
  liveUrl?: string;
  imageUrl?: string;
  technologies: string[];
  highlights: string[];
  featured: boolean;
  category?: string;
}

export interface Testimonial {
  name: string;
  role: string;
  company: string;
  quote: string;
  avatarUrl?: string;
  linkedInUrl?: string;
}

export interface SkillCategory {
  title: string;
  skills: string[];
}

const DEFAULT_CATEGORY = "Other";

export type ResolvedProject = Project & { category: string };

export interface SiteData {
  personal: PersonalInfo;
  experience: Experience[];
  projects: ResolvedProject[];
  skills: SkillCategory[];
  testimonials: Testimonial[];
}

interface GraphQLResponse {
  data: {
    siteSectionCollection: {
      items: { sectionId: string; content: unknown }[];
    };
  };
  errors?: { message: string }[];
}

const ALL_SECTIONS_QUERY = `{
  siteSectionCollection {
    items {
      sectionId
      content
    }
  }
}`;

/** Per isolate, so image requests don't repeat the query. */
const MEMO_TTL_MS = 60_000;
let memo: { key: string; expires: number; data: SiteData } | null = null;

const FETCH_TIMEOUT_MS = 8000;

// Hand-written JSON in the CMS: check the fields the UI relies on.

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string");

const hasTexts = (v: unknown, keys: readonly string[]): boolean =>
  Array.isArray(v) &&
  v.every(
    (x) => isObject(x) && keys.every((key) => typeof x[key] === "string"),
  );

const isPersonalInfo = (v: unknown): v is PersonalInfo =>
  isObject(v) &&
  typeof v.name === "string" &&
  typeof v.title === "string" &&
  typeof v.email === "string" &&
  safeContactUrl("mailto", v.email) !== undefined &&
  (v.phone === undefined ||
    (typeof v.phone === "string" &&
      safeContactUrl("tel", v.phone) !== undefined)) &&
  typeof v.heroTagline === "string" &&
  hasTexts(v.heroStats, ["value", "label"]) &&
  isStringArray(v.bio) &&
  isStringArray(v.highlights);

const isExperience = (v: unknown): v is Experience =>
  isObject(v) &&
  typeof v.company === "string" &&
  typeof v.role === "string" &&
  typeof v.period === "string" &&
  typeof v.description === "string" &&
  hasTexts(v.achievements, ["text", "metric"]) &&
  isStringArray(v.technologies);

const isProject = (v: unknown): v is Project =>
  isObject(v) &&
  typeof v.name === "string" &&
  typeof v.slug === "string" &&
  typeof v.shortDescription === "string" &&
  typeof v.longDescription === "string" &&
  isStringArray(v.technologies) &&
  isStringArray(v.highlights);

const isSkillCategory = (v: unknown): v is SkillCategory =>
  isObject(v) && typeof v.title === "string" && isStringArray(v.skills);

const isTestimonial = (v: unknown): v is Testimonial =>
  isObject(v) &&
  typeof v.name === "string" &&
  typeof v.role === "string" &&
  typeof v.company === "string" &&
  typeof v.quote === "string";

export class ContentfulClient {
  private graphqlUrl: string;
  private accessToken: string;
  private spaceId: string;

  constructor(spaceId: string, accessToken: string) {
    if (!spaceId || !accessToken) {
      throw new Error(
        `Contentful is not configured: ${!spaceId ? "CONTENTFUL_SPACE_ID" : ""}${!spaceId && !accessToken ? " and " : ""}${!accessToken ? "CONTENTFUL_ACCESS_TOKEN" : ""} missing from the Worker environment`,
      );
    }
    this.spaceId = spaceId;
    this.accessToken = accessToken;
    this.graphqlUrl = `https://graphql.contentful.com/content/v1/spaces/${spaceId}/environments/master`;
  }

  async getAllData(): Promise<SiteData> {
    const now = Date.now();
    if (memo && memo.key === this.spaceId && memo.expires > now) {
      return memo.data;
    }

    const data = await this.fetchAllData();
    memo = { key: this.spaceId, expires: now + MEMO_TTL_MS, data };
    return data;
  }

  private async fetchAllData(): Promise<SiteData> {
    console.log("[Contentful] Fetching via GraphQL");
    const res = await fetch(this.graphqlUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.accessToken}`,
      },
      body: JSON.stringify({ query: ALL_SECTIONS_QUERY }),
      // Workers don't cache POST: this only matters if the query becomes a GET.
      cf: { cacheTtl: 3600, cacheEverything: true },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    } as RequestInit);

    console.log(
      "[Contentful] cf-cache-status:",
      res.headers.get("cf-cache-status"),
    );

    if (!res.ok) {
      throw new Error(`Contentful GraphQL error: ${res.status}`);
    }

    const json: GraphQLResponse = await res.json();
    if (json.errors?.length) {
      throw new Error(`Contentful GraphQL: ${json.errors[0].message}`);
    }

    const sections = new Map(
      json.data.siteSectionCollection.items.map((item) => [
        item.sectionId,
        item.content,
      ]),
    );

    /** Invalid entries are dropped and logged. */
    const getList = <T>(id: string, isValid: (v: unknown) => v is T): T[] => {
      const content = sections.get(id);
      if (content == null) {
        console.warn(`[Contentful] Section "${id}" missing — rendering empty`);
        return [];
      }
      if (!Array.isArray(content)) {
        console.warn(`[Contentful] Section "${id}" is not an array — skipping`);
        return [];
      }

      const valid = content.filter(isValid);
      if (valid.length !== content.length) {
        console.warn(
          `[Contentful] Section "${id}": dropped ${content.length - valid.length}/${content.length} malformed entries`,
        );
      }
      return valid;
    };

    // The page can't render without it.
    const personal = sections.get("personal");
    if (!isPersonalInfo(personal)) {
      throw new Error(
        `Contentful section "personal" is missing or malformed (expected name, title, email, heroTagline, heroStats[], bio[], highlights[]); got: ${JSON.stringify(personal)?.slice(0, 200)}`,
      );
    }

    /** Drops unsafe schemes (javascript:) before they reach an href. */
    const sanitizeLinks = <T extends object>(
      entry: T,
      fields: ReadonlyArray<keyof T>,
    ): T => {
      const out = { ...entry };
      for (const field of fields) {
        const raw = out[field];
        if (typeof raw !== "string") continue;
        const safe = safeHttpUrl(raw);
        if (safe === undefined) {
          console.warn(
            `[Contentful] Dropped unsafe URL in "${String(field)}": ${raw.slice(0, 60)}`,
          );
        }
        out[field] = safe as T[keyof T];
      }
      return out;
    };

    return {
      personal: sanitizeLinks(personal, [
        "githubUrl",
        "linkedinUrl",
        "resumeUrl",
      ]),
      experience: getList("experience", isExperience).map((e) =>
        sanitizeLinks(e, ["website", "imageUrl"]),
      ),
      projects: getList("projects", isProject).map((p) => ({
        ...sanitizeLinks(p, ["githubUrl", "liveUrl", "imageUrl"]),
        category: p.category ?? DEFAULT_CATEGORY,
      })),
      skills: getList("skills", isSkillCategory),
      testimonials: getList("testimonials", isTestimonial).map((t) =>
        sanitizeLinks(t, ["avatarUrl", "linkedInUrl"]),
      ),
    };
  }
}
