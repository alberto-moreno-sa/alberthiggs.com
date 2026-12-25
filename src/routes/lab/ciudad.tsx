import { createFileRoute } from "@tanstack/react-router";
import { CiudadHero } from "~/components/ciudad/CiudadHero";

/**
 * /lab/ciudad — prototype of the "La ciudad medida" hero.
 *
 * A lab route: it does not touch the home page, reads nothing from the CMS,
 * and asks crawlers to leave it alone. Everything it shows is static copy plus
 * the LiDAR tiles already served for /lab/survey.
 */
export const Route = createFileRoute("/lab/ciudad")({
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
