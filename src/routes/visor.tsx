import { createFileRoute } from "@tanstack/react-router";
import { CiudadVisor } from "~/components/ciudad/CiudadVisor";
import { canonical, pageMeta, viewerPage } from "~/lib/seo";

export const Route = createFileRoute("/visor")({
  staticData: { cityPreload: true },
  head: () => ({
    meta: pageMeta(viewerPage),
    links: [canonical(viewerPage.path)],
  }),
  component: CiudadVisor,
});
