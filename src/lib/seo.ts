import type { PersonalInfo } from "./contentful";
import { safeHttpUrl } from "./safeUrl";

const SITE_URL = "https://alberthiggs.com";

export const siteConfig = {
  url: SITE_URL,
  title: "Alberto Moreno — Senior Software Engineer",
  description:
    "Senior Software Engineer with 13+ years of experience architecting scalable frontend ecosystems. Specialized in React, TypeScript, and high-performance web applications.",
  shortDescription:
    "13+ years architecting scalable frontend ecosystems supporting millions of users.",
  ogImage: `${SITE_URL}/og-image.jpg`,
  themeColor: "#0a0a0a",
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

export const rootMeta = [
  // Under Remix these two were literal JSX in root.tsx's <head>. TanStack Start
  // builds the head from this array instead and injects neither for you, so
  // they have to be declared here. Without the viewport tag mobile browsers lay
  // the page out on a ~980px virtual viewport and pan-and-zoom it instead of
  // reflowing (WCAG 1.4.10). charSet has to land in the first 1024 bytes, hence
  // first in the list.
  { charSet: "utf-8" },
  { name: "viewport", content: "width=device-width, initial-scale=1" },
  { title: siteConfig.title },
  { name: "description", content: siteConfig.description },
  { name: "theme-color", content: siteConfig.themeColor },
  { property: "og:title", content: siteConfig.title },
  { property: "og:description", content: siteConfig.shortDescription },
  { property: "og:type", content: "website" },
  { property: "og:url", content: siteConfig.url },
  { property: "og:image", content: siteConfig.ogImage },
  { property: "og:image:type", content: "image/jpeg" },
  { property: "og:image:width", content: "1200" },
  { property: "og:image:height", content: "630" },
];

/** The one address of a page, whatever name or query it was reached by. */
export const canonical = (path: `/${string}`) => ({
  rel: "canonical",
  href: `${siteConfig.url}${path}`,
});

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
