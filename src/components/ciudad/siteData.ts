/** Live CMS data, or the snapshot when Contentful is unavailable. */
import { createServerFn } from "@tanstack/react-start";
import { env } from "cloudflare:workers";
import { ContentfulClient, type SiteData } from "~/lib/contentful";
import { SITE_SNAPSHOT } from "./siteSnapshot";

export const getCiudadData = createServerFn().handler(
  async (): Promise<SiteData> => {
    try {
      const client = new ContentfulClient(
        env.CONTENTFUL_SPACE_ID,
        env.CONTENTFUL_ACCESS_TOKEN,
      );
      return await client.getAllData();
    } catch (err: unknown) {
      console.warn(
        "[ciudad] Contentful unavailable, serving the snapshot:",
        err instanceof Error ? err.message : err,
      );
      return SITE_SNAPSHOT;
    }
  },
);
