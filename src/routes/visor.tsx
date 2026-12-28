import { createFileRoute } from "@tanstack/react-router";
import { CiudadVisor } from "~/components/ciudad/CiudadVisor";
import { cityPreloadLinks } from "~/lib/cityPreload";

/**
 * /visor — the city's live viewer on its own, full screen: where "Open the
 * full viewer" on the home and "Open full screen" under station 04's frame
 * lead (see CiudadVisor).
 */
export const Route = createFileRoute("/visor")({
  head: () => ({
    links: cityPreloadLinks,
    meta: [
      { title: "Visor de la ciudad — Alberto Moreno" },
      {
        name: "description",
        content:
          "The Paseo de la Reforma corridor in wireframe, full screen: 12,414 buildings at heights measured from public LiDAR, with simulated traffic. Orbit, zoom and walk the flight line.",
      },
    ],
  }),
  component: CiudadVisor,
});
