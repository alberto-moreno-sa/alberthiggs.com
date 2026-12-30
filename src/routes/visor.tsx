import { createFileRoute } from "@tanstack/react-router";
import { CiudadVisor } from "~/components/ciudad/CiudadVisor";
import { canonical } from "~/lib/seo";

/**
 * /visor — the city's live viewer on its own, full screen: where "Open the
 * full viewer" on the home and "Open full screen" over station 05's frame
 * lead (see CiudadVisor). The city's index and streets go out with the
 * HTML (CityPreload, via the shell).
 */
export const Route = createFileRoute("/visor")({
  staticData: { cityPreload: true },
  head: () => ({
    meta: [
      { title: "City viewer — Alberto Moreno" },
      {
        name: "description",
        content:
          "The Paseo de la Reforma corridor in wireframe, full screen: 12,414 buildings at heights measured from public LiDAR, with simulated traffic. Orbit, zoom and walk the flight line.",
      },
    ],
    links: [canonical("/visor")],
  }),
  component: CiudadVisor,
});
