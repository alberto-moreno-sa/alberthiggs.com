import { createFileRoute } from "@tanstack/react-router";
import { CiudadVisor } from "~/components/ciudad/CiudadVisor";
import { canonical, pageMeta, viewerPage } from "~/lib/seo";

/**
 * /visor — the city's live viewer on its own, in the whole window: where "Open the
 * full viewer" on the home and "Open full screen" over station 05's frame
 * lead (see CiudadVisor). The city's index and streets go out with the
 * HTML (CityPreload, via the shell).
 */
export const Route = createFileRoute("/visor")({
  staticData: { cityPreload: true },
  head: () => ({
    meta: pageMeta(viewerPage),
    links: [canonical(viewerPage.path)],
  }),
  component: CiudadVisor,
});
