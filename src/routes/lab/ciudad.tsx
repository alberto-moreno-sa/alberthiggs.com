import { createFileRoute } from "@tanstack/react-router";
import { CiudadHero } from "~/components/ciudad/CiudadHero";
import { getCiudadData } from "~/components/ciudad/siteData";

/**
 * /lab/ciudad — prototype of the "La ciudad medida" hero.
 *
 * A lab route: it does not touch the home page and asks crawlers to leave it
 * alone. The loader serves the same CMS content as the home (with a static
 * snapshot when the Worker has no credentials); the city itself streams from
 * the LiDAR tiles under /data/city, synced from the viewer package.
 */
export const Route = createFileRoute("/lab/ciudad")({
  loader: () => getCiudadData(),
  head: () => ({
    meta: [
      { title: "La ciudad medida — Alberto Moreno" },
      {
        name: "description",
        content:
          "Hero prototype: the Paseo de la Reforma corridor in wireframe, 12,414 buildings at heights measured from public LiDAR, flown by scroll.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CiudadHero,
});
