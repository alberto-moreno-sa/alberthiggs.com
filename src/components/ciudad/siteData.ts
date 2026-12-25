/**
 * ciudad/siteData.ts — The route's data: live CMS when possible, snapshot
 * otherwise.
 *
 * Same client and same query as the home page, so the stations show exactly
 * what the home shows and nothing is authored twice. The snapshot is the
 * fallback for a Worker without Contentful credentials (a fresh worktree
 * without .dev.vars) or a CMS outage; the warning names which one happened.
 */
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
