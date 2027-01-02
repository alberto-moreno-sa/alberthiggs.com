#!/usr/bin/env node
// Two-step deploy. First the live release again, plus the new release's assets;
// then the new release, plus the live one's. While Cloudflare rolls out, a page
// from either one can ask the other for its files. LIVE_SHA is the commit in
// production.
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
const settleSeconds = Number(process.env.SETTLE_SECONDS ?? 30);

const run = (command, args, options = {}) =>
  execFileSync(command, args, { cwd: root, stdio: "inherit", ...options });

const warn = (message) => console.log(`::warning::${message}`);

const deploy = (cwd) => run("npx", ["wrangler", "deploy"], { cwd });

const addAssets = (from, to) => {
  const added = readdirSync(join(from, ASSETS)).filter(
    (file) => !existsSync(join(to, ASSETS, file)),
  );
  for (const file of added) {
    copyFileSync(join(from, ASSETS, file), join(to, ASSETS, file));
  }
  return added;
};

const buildLive = (dir) => {
  // Dependencies run install scripts: keep the Cloudflare token out of their
  // env.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !k.startsWith("CLOUDFLARE_")),
  );
  try {
    try {
      run("git", ["cat-file", "-e", `${liveSha}^{commit}`], {
        stdio: "ignore",
      });
    } catch {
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
    // Before the live assets are copied in.
    const added = addAssets(root, live);
    addAssets(live, root);
    if (added.length > 0) {
      console.log(`[deploy] 1/2: ${liveSha} with ${added.length} new files`);
      try {
        deploy(live);
        await sleep(settleSeconds * 1000);
      } catch (error) {
        // Don't hold the new release back for this.
        warn(`The live release could not go up again: ${error.message}`);
      }
    }
  } else {
    warn("Deploying in one step: a page may miss its files for a few seconds.");
  }
  console.log("[deploy] the new release");
  deploy(root);
} finally {
  // Already deployed: a leftover folder is not a failure.
  try {
    rmSync(temp, { recursive: true, force: true });
    run("git", ["worktree", "prune"]);
  } catch (error) {
    warn(`The live release's checkout was left behind: ${error.message}`);
  }
}
