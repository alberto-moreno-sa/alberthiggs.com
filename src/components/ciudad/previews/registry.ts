/** Keyed by repository, since names and slugs come from the CMS. */
import type { Draw, Preview } from "./scene";

/** A failed load can be retried. */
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

export const previewFor = (githubUrl: string | undefined): Preview | null => {
  const repository = githubUrl?.replace(/\/+$/, "").split("/").at(-1) ?? "";
  return Object.hasOwn(PREVIEWS, repository) ? PREVIEWS[repository] : null;
};
