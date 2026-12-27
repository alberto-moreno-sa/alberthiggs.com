import { createFileRoute } from "@tanstack/react-router";
import { CiudadVisor } from "~/components/ciudad/CiudadVisor";

/**
 * /lab/visor — the city's live viewer on its own, full screen: where "Open
 * full screen" on /lab/ciudad leads (see CiudadVisor). A lab route, like
 * /lab/ciudad: crawlers are asked to leave it alone.
 */
export const Route = createFileRoute("/lab/visor")({
  head: () => ({
    meta: [
      { title: "Visor de la ciudad — Alberto Moreno" },
      {
        name: "description",
        content:
          "The Paseo de la Reforma corridor in wireframe, full screen: 12,414 buildings at heights measured from public LiDAR, with simulated traffic. Orbit, zoom and walk the flight line.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CiudadVisor,
});
