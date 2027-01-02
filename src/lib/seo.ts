import type { PersonalInfo } from "./contentful";
import { safeHttpUrl } from "./safeUrl";

const SITE_URL = "https://alberthiggs.com";

export const siteConfig = {
  url: SITE_URL,
  title: "Alberto Moreno — Senior Software Engineer, Design Systems & AI",
  description:
    "Senior software engineer with 13+ years building design systems, APIs and AI-driven tools other teams depend on. Experience, projects and a measured 3D city.",
  themeColor: "#0a0a0a",
};

interface Page {
  path: `/${string}`;
  title: string;
  description: string;
  /**
   * In public/, 1200 × 630. Rename it when it changes: social networks cache by
   * URL.
   */
  image: `/${string}.jpg`;
  imageAlt: string;
}

const homePage: Page = {
  path: "/",
  title: siteConfig.title,
  description: siteConfig.description,
  image: "/og-home.jpg",
  imageAlt:
    "Alberto Moreno, Senior Software Engineer, beside a wireframe of Mexico City's Reforma avenue with the Angel of Independence.",
};

export const viewerPage: Page = {
  path: "/visor",
  title: "City viewer: Paseo de la Reforma in 3D — Alberto Moreno",
  description:
    "Fly over Mexico City's Paseo de la Reforma: 12,414 buildings at heights measured from public LiDAR, in live 3D with simulated traffic.",
  image: "/og-visor.jpg",
  imageAlt:
    "A wireframe of Mexico City along Paseo de la Reforma, drawn from public LiDAR.",
};

export const rootLinks = [
  // The <h1> font, likely the LCP element.
  {
    rel: "preload",
    href: "/fonts/jetbrains-mono-latin.woff2",
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous" as const,
  },
  { rel: "icon", href: "/favicon.ico", sizes: "any" },
  {
    rel: "icon",
    href: "/favicon-32x32.png",
    type: "image/png",
    sizes: "32x32",
  },
  {
    rel: "icon",
    href: "/favicon-16x16.png",
    type: "image/png",
    sizes: "16x16",
  },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
  { rel: "manifest", href: "/site.webmanifest" },
];

export const canonical = (path: `/${string}`) => ({
  rel: "canonical",
  href: `${siteConfig.url}${path}`,
});

export const pageMeta = (page: Page) => [
  { title: page.title },
  { name: "description", content: page.description },
  { property: "og:title", content: page.title },
  { property: "og:description", content: page.description },
  { property: "og:url", content: canonical(page.path).href },
  { property: "og:image", content: `${SITE_URL}${page.image}` },
  { property: "og:image:alt", content: page.imageAlt },
  { name: "twitter:card", content: "summary_large_image" },
];

export const rootMeta = [
  // charSet has to be in the first 1024 bytes.
  { charSet: "utf-8" },
  { name: "viewport", content: "width=device-width, initial-scale=1" },
  ...pageMeta(homePage),
  { name: "theme-color", content: siteConfig.themeColor },
  { property: "og:site_name", content: "Alberto Moreno" },
  { property: "og:type", content: "website" },
  { property: "og:image:type", content: "image/jpeg" },
  { property: "og:image:width", content: "1200" },
  { property: "og:image:height", content: "630" },
];

/** Email and phone stay out of here. */
export const profilePage = (personal: PersonalInfo) => ({
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: canonical("/").href,
  name: siteConfig.title,
  description: siteConfig.description,
  inLanguage: "en",
  mainEntity: {
    "@type": "Person",
    name: personal.name,
    jobTitle: personal.title,
    description: personal.heroTagline,
    url: canonical("/").href,
    knowsAbout: personal.highlights,
    sameAs: [personal.githubUrl, personal.linkedinUrl].flatMap(
      (url) => safeHttpUrl(url) ?? [],
    ),
  },
});

/** Escapes `<` so CMS text can't close the script tag. */
export const jsonLd = (data: object): string =>
  JSON.stringify(data).replace(/</g, "\\u003c");
