#!/usr/bin/env node
// Deploys the build in dist/ without a moment in which a page can ask for a
// file that is not there.
//
// A deploy takes a few seconds to reach all of Cloudflare, and each request
// lands on either release: a page of one can ask the other for its stylesheet
// and get a 404. Every file under /assets is named by its content, so both
// releases' files fit in one deploy, and going up in two steps covers both
// ways round:
//
//   1. the live release again, with the new files beside its own;
//   2. once that has settled, the new release, with the live one's files.
//
// The second also serves the tabs left open on the old page, which load the
// rest of its chunks as they scroll.
//
// LIVE_SHA is the commit in production; it is rebuilt here, since a build is
// reproducible from its lockfile. Without it, or if it no longer builds, the
// new release goes up in one step, as `wrangler deploy` alone would.
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const ASSETS = "dist/client/assets";
const root = process.cwd();
const liveSha = process.env.LIVE_SHA?.trim();
/** Ten times the "few seconds" Cloudflare gives for a deploy to spread. */
const settleSeconds = Number(process.env.SETTLE_SECONDS ?? 30);

const run = (command, args, options = {}) =>
  execFileSync(command, args, { cwd: root, stdio: "inherit", ...options });

const warn = (message) => console.log(`::warning::${message}`);

const deploy = (cwd) => run("npx", ["wrangler", "deploy"], { cwd });

/** The files of one release that another lacks, copied over; their names. */
const addAssets = (from, to) => {
  const added = readdirSync(join(from, ASSETS)).filter(
    (file) => !existsSync(join(to, ASSETS, file)),
  );
  for (const file of added) {
    copyFileSync(join(from, ASSETS, file), join(to, ASSETS, file));
  }
  return added;
};

/** Checks the live release out in `dir` and builds it; whether it did. */
const buildLive = (dir) => {
  // Installing and building runs the dependencies' own code: not with the
  // Cloudflare token in its environment.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !k.startsWith("CLOUDFLARE_")),
  );
  try {
    try {
      run("git", ["cat-file", "-e", `${liveSha}^{commit}`], {
        stdio: "ignore",
      });
    } catch {
      // CI checks out one commit only.
      run("git", ["fetch", "--depth=1", "origin", liveSha]);
    }
    run("git", ["worktree", "add", "--detach", dir, liveSha]);
    run("npm", ["ci"], { cwd: dir, env });
    run("npm", ["run", "build"], { cwd: dir, env });
    return true;
  } catch (error) {
    warn(`The live release ${liveSha} could not be built: ${error.message}`);
    return false;
  }
};

const temp = mkdtempSync(join(tmpdir(), "live-release-"));
const live = resolve(temp, "live");
try {
  if (!liveSha) warn("No live release given.");
  if (liveSha && buildLive(live)) {
    // What the new release brings is read before the live one's files join it.
    const added = addAssets(root, live);
    addAssets(live, root);
    if (added.length > 0) {
      console.log(`[deploy] 1/2: ${liveSha} with ${added.length} new files`);
      try {
        deploy(live);
        await sleep(settleSeconds * 1000);
      } catch (error) {
        // Not worth holding the new release back for: it would hold back
        // every one after it too.
        warn(`The live release could not go up again: ${error.message}`);
      }
    }
  } else {
    warn("Deploying in one step: a page may miss its files for a few seconds.");
  }
  console.log("[deploy] the new release");
  deploy(root);
} finally {
  // The release is up by now: a leftover folder does not make it a failed one.
  try {
    rmSync(temp, { recursive: true, force: true });
    run("git", ["worktree", "prune"]);
  } catch (error) {
    warn(`The live release's checkout was left behind: ${error.message}`);
  }
}
