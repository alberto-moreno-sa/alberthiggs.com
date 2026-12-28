import { createFileRoute } from "@tanstack/react-router";
import { CiudadHero } from "~/components/ciudad/CiudadHero";
import { getCiudadData } from "~/components/ciudad/siteData";
import { cityPreloadLinks } from "~/lib/cityPreload";

/**
 * / — "La ciudad medida": the site is the city.
 *
 * The loader serves the CMS content, with a static snapshot when the Worker
 * has no credentials or Contentful is down; the city itself streams from the
 * LiDAR tiles under /data/city, synced from the viewer package. Title,
 * description and Open Graph tags come from the root route (lib/seo.ts).
 */
export const Route = createFileRoute("/")({
  head: () => ({ links: cityPreloadLinks }),
  loader: () => getCiudadData(),
  component: CiudadHero,
});
