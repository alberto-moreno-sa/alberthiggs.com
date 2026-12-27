import { createFileRoute } from "@tanstack/react-router";
import { siteConfig } from "~/lib/seo";

/**
 * Indexable routes.
 *
 * Deliberately hand-listed: the site is one page, and every entry here is
 * static. The lab routes (/lab/ciudad, /lab/visor) ask crawlers to leave them
 * alone, so they are not listed; /lab/survey, which was, now redirects to the
 * viewer. Add new public routes as they appear.
 */
const ROUTES = [{ path: "/", changefreq: "monthly", priority: "1.0" }];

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
