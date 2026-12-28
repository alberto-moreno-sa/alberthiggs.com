import { createFileRoute } from "@tanstack/react-router";
import { siteConfig } from "~/lib/seo";

/**
 * Indexable routes.
 *
 * Deliberately hand-listed: the site is the home and its full-screen viewer,
 * and every entry here is static. /lab/survey, once listed, now redirects to
 * /visor and is left out. Add new public routes as they appear.
 */
const ROUTES = [
  { path: "/", changefreq: "monthly", priority: "1.0" },
  { path: "/visor", changefreq: "monthly", priority: "0.7" },
];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ROUTES.map(
  ({ path, changefreq, priority }) => `  <url>
    <loc>${siteConfig.url}${path === "/" ? "" : path}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`,
).join("\n")}
</urlset>`;

        return new Response(sitemap, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=86400, s-maxage=604800",
          },
        });
      },
    },
  },
});
