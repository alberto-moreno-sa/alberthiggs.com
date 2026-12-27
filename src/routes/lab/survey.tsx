import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * /lab/survey — where the earlier flyover lived, and the sitemap's entry for
 * a while, so the URL is out there. It sends whoever still has it to the
 * viewer that replaced it.
 */
export const Route = createFileRoute("/lab/survey")({
  beforeLoad: () => {
    throw redirect({ to: "/lab/visor", statusCode: 301 });
  },
});
