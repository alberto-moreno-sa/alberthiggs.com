import { createFileRoute, redirect } from "@tanstack/react-router";

/** Old URL, still out there. */
export const Route = createFileRoute("/lab/survey")({
  beforeLoad: () => {
    throw redirect({ to: "/visor", statusCode: 301 });
  },
});
