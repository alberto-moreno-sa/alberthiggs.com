/**
 * previews/registry.ts — Which projects have a preview, by repository.
 *
 * By repository and not by slug: the CMS names the projects, and the drawing
 * is of what is in the code. A project without one simply has no preview.
 * Only the words are here; each drawing is a chunk of its own, fetched when
 * its frame is about to be seen.
 */
import type { Draw, Preview } from "./scene";

/** One fetch however many times it is shown; a failed one can be retried. */
const once = (load: () => Promise<Draw>): (() => Promise<Draw>) => {
  let loading: Promise<Draw> | null = null;
  return () => {
    loading ??= load().catch((error: unknown) => {
      loading = null;
      throw error;
    });
    return loading;
  };
};

const PREVIEWS: Readonly<Record<string, Preview>> = {
  "cdmx-lidar": {
    description:
      "Building footprints around Torre Mayor; a sweep crosses them and each building rises to its measured height.",
    caption: ["Footprint, sweep, height", "Around Torre Mayor"],
    still: 8,
    load: once(() => import("./lidar").then((m) => m.loadLidar())),
  },
  "alberthiggs.com": {
    description:
      "This page scrolling station by station on a computer and a phone.",
    caption: ["This page, on two screens", "Real captures"],
    still: 7.4,
    load: once(() => import("./site").then((m) => m.loadSite())),
  },
  "frontend-platform": {
    description:
      "Using a component of the UI kit sends an event that moves the dashboard's bars. The events are simulated.",
    caption: ["Each use, counted live", "Simulated events"],
    still: 6.7,
    load: once(() => import("./platform").then((m) => m.loadPlatform())),
  },
  "github-cms-sync": {
    description:
      "Repositories are ticked and numbered, and the chosen ones appear on the site in that order.",
    caption: ["Tick, number, publish", "Real repositories"],
    still: 9.5,
    load: once(() => import("./sync").then((m) => m.loadSync())),
  },
  "go-service-kit": {
    description:
      "A Go service embeds the shared client, and each call it types lights up a method that came with it.",
    caption: ["Embed the client, get its methods", "From the README"],
    still: 7.5,
    load: once(() => import("./kit").then((m) => m.loadKit())),
  },
};

/** The preview of the project whose repository is at `githubUrl`, if any. */
export const previewFor = (githubUrl: string | undefined): Preview | null => {
  const repository = githubUrl?.replace(/\/+$/, "").split("/").at(-1) ?? "";
  return Object.hasOwn(PREVIEWS, repository) ? PREVIEWS[repository] : null;
};
