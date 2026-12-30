import { createFileRoute } from "@tanstack/react-router";
import { CiudadHero } from "~/components/ciudad/CiudadHero";
import { getCiudadData } from "~/components/ciudad/siteData";
import { canonical } from "~/lib/seo";

/**
 * / — "La ciudad medida": the site is the city.
 *
 * The loader serves the CMS content, with a static snapshot when the Worker
 * has no credentials or Contentful is down; the city itself streams from the
 * LiDAR tiles under /data/city, synced from the viewer package, and its
 * index and streets go out with the HTML (CityPreload, via the shell). Title,
 * description and Open Graph tags come from the root route (lib/seo.ts); who
 * the page is about, for machines, from CiudadHero.
 */
export const Route = createFileRoute("/")({
  staticData: { cityPreload: true },
  loader: () => getCiudadData(),
  head: () => ({ links: [canonical("/")] }),
  component: CiudadHero,
});
