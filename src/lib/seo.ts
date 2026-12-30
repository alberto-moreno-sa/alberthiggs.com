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

/** What a search result says of a page, and the card it is shared with. */
interface Page {
  path: `/${string}`;
  title: string;
  description: string;
  /** In `public/`, 1200 × 630. A new picture takes a new name: the networks
      keep the one they already have for an address. */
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
  // The Hero <h1> renders in JetBrains Mono and is the likely LCP element.
  // Without this, the font is only discovered once app.css is parsed.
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

/** The one address of a page, whatever name or query it was reached by. */
export const canonical = (path: `/${string}`) => ({
  rel: "canonical",
  href: `${siteConfig.url}${path}`,
});

/** A page's title, description and card; a route's win over the root's. */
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
  // Under Remix these two were literal JSX in root.tsx's <head>. TanStack Start
  // builds the head from this array instead and injects neither for you, so
  // they have to be declared here. Without the viewport tag mobile browsers lay
  // the page out on a ~980px virtual viewport and pan-and-zoom it instead of
  // reflowing (WCAG 1.4.10). charSet has to land in the first 1024 bytes, hence
  // first in the list.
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

/**
 * What the home is, for machines (schema.org, as JSON-LD): a person's
 * professional page. Search engines and web filters otherwise have to work it
 * out from a page about a city. The email and the phone are on the page for
 * people and stay out of here.
 */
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

/**
 * Data for machines as the text of a `<script type="application/ld+json">`.
 * The browser does not run it, but it does end it at the first `</script`,
 * and the words come from the CMS: no `<` gets through as itself.
 */
export const jsonLd = (data: object): string =>
  JSON.stringify(data).replace(/</g, "\\u003c");
