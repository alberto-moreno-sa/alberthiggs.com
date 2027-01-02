import { createFileRoute } from "@tanstack/react-router";
import { CiudadHero } from "~/components/ciudad/CiudadHero";
import { getCiudadData } from "~/components/ciudad/siteData";
import { canonical } from "~/lib/seo";

export const Route = createFileRoute("/")({
  staticData: { cityPreload: true },
  loader: () => getCiudadData(),
  head: () => ({ links: [canonical("/")] }),
  component: CiudadHero,
});
