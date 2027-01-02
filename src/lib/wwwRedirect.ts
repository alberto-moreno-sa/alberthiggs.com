import { siteConfig } from "./seo";

export const wwwRedirect = (url: string): Response | undefined => {
  const { hostname, pathname, search } = new URL(url);
  if (hostname !== `www.${new URL(siteConfig.url).hostname}`) return undefined;
  return new Response(null, {
    status: 301,
    headers: { Location: `${siteConfig.url}${pathname}${search}` },
  });
};
