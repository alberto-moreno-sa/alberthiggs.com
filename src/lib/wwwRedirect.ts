import { siteConfig } from "./seo";

/**
 * www is the same site under another name: it answers with a redirect to the
 * address the site goes by, same page and query, so there is one copy to
 * cache and to index. The browser carries the `#section` over by itself.
 *
 * www reaches the Worker as a Custom Domain of its own, added in Cloudflare's
 * dashboard like the main one.
 */
export const wwwRedirect = (url: string): Response | undefined => {
  const { hostname, pathname, search } = new URL(url);
  if (hostname !== `www.${new URL(siteConfig.url).hostname}`) return undefined;
  return new Response(null, {
    status: 301,
    headers: { Location: `${siteConfig.url}${pathname}${search}` },
  });
};
