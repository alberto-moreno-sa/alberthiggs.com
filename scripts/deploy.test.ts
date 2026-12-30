import { execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const SCRIPT = resolve("scripts/deploy.mjs");

/**
 * A repository whose first commit is the live release, and stand-ins for npm
 * and wrangler: `npm run build` writes the assets the commit's `assets.txt`
 * names, and each deploy logs which release's worker went up, with which files.
 */
let repo: string;
let bin: string;
let log: string;

const git = (...args: string[]): string =>
  execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim();

const command = (name: string, body: string): void => {
  const file = join(bin, name);
  writeFileSync(file, `#!/bin/sh\n${body}\n`);
  chmodSync(file, 0o755);
};

const release = (name: string, assets: string[]): string => {
  writeFileSync(join(repo, "assets.txt"), `${assets.join("\n")}\n`);
  writeFileSync(join(repo, "worker.txt"), name);
  git("add", "assets.txt", "worker.txt");
  git("commit", "-qm", name);
  return git("rev-parse", "HEAD");
};

/** What CI has already done when the script starts: the new release, built. */
const build = (): void => {
  execFileSync("npm", ["run", "build"], { cwd: repo, env: env() });
};

const env = (extra: Record<string, string> = {}) => ({
  ...process.env,
  PATH: `${bin}:${process.env.PATH}`,
  DEPLOY_LOG: log,
  SETTLE_SECONDS: "0",
  ...extra,
});

const deploy = (live: string | undefined, extra = {}) => {
  const run = spawnSync(process.execPath, [SCRIPT], {
    cwd: repo,
    env: env({ LIVE_SHA: live ?? "", ...extra }),
    encoding: "utf8",
  });
  return { status: run.status, output: run.stdout + run.stderr };
};

const deploys = (): string[] =>
  readFileSync(log, "utf8").split("\n").filter(Boolean);

beforeEach(() => {
  const root = mkdtempSync(join(tmpdir(), "deploy-"));
  repo = join(root, "repo");
  bin = join(root, "bin");
  log = join(root, "deploys.log");
  mkdirSync(repo);
  mkdirSync(bin);
  writeFileSync(log, "");
  command(
    "npm",
    `[ "$1" = ci ] && exit 0
[ -n "$BREAK_BUILD" ] && exit 1
mkdir -p dist/client/assets
while read -r f; do cat worker.txt > "dist/client/assets/$f"; done < assets.txt`,
  );
  command(
    "npx",
    `echo "$(cat worker.txt): $(ls dist/client/assets | xargs)" >> "$DEPLOY_LOG"
[ "$(cat worker.txt)" != "$BREAK_DEPLOY" ]`,
  );
  git("init", "-q");
  git("config", "user.email", "test@example.com");
  git("config", "user.name", "Test");
  git("config", "commit.gpgsign", "false");
});

afterEach(() => {
  rmSync(resolve(repo, ".."), { recursive: true, force: true });
});

describe("deploy", () => {
  it("puts both releases' files up under the live page before the new one", () => {
    const live = release("live", ["old.js", "shared.js"]);
    release("new", ["new.js", "shared.js"]);
    build();

    expect(deploy(live).status).toBe(0);
    expect(deploys()).toEqual([
      "live: new.js old.js shared.js",
      "new: new.js old.js shared.js",
    ]);
  });

  it("leaves each release its own copy of a file they share", () => {
    const live = release("live", ["old.js", "shared.js"]);
    release("new", ["new.js", "shared.js"]);
    build();
    deploy(live);

    const read = (f: string) =>
      readFileSync(join(repo, "dist/client/assets", f), "utf8");
    expect([read("old.js"), read("new.js"), read("shared.js")]).toEqual([
      "live",
      "new",
      "new",
    ]);
  });

  it("deploys once when no page asks for a different file", () => {
    const live = release("live", ["app.js"]);
    release("new", ["app.js"]);
    build();

    expect(deploy(live).status).toBe(0);
    expect(deploys()).toEqual(["new: app.js"]);
  });

  it("deploys once when nothing is live yet", () => {
    release("new", ["new.js"]);
    build();

    expect(deploy(undefined).status).toBe(0);
    expect(deploys()).toEqual(["new: new.js"]);
  });

  it("still deploys, with a warning, when the live release no longer builds", () => {
    const live = release("live", ["old.js"]);
    release("new", ["new.js"]);
    build();

    const run = deploy(live, { BREAK_BUILD: "1" });
    expect(run.status).toBe(0);
    expect(run.output).toContain("::warning::");
    expect(deploys()).toEqual(["new: new.js"]);
  });

  it("goes on to the new release, with a warning, when the live one is refused", () => {
    const live = release("live", ["old.js"]);
    release("new", ["new.js"]);
    build();

    const run = deploy(live, { BREAK_DEPLOY: "live" });
    expect(run.status).toBe(0);
    expect(run.output).toContain("::warning::");
    expect(deploys()).toEqual(["live: new.js old.js", "new: new.js old.js"]);
  });

  it("fails when the new release is refused", () => {
    const live = release("live", ["old.js"]);
    release("new", ["new.js"]);
    build();

    expect(deploy(live, { BREAK_DEPLOY: "new" }).status).not.toBe(0);
  });

  it("is a success once the new release is up, whatever the cleanup does", () => {
    const live = release("live", ["old.js"]);
    release("new", ["new.js"]);
    build();
    const real = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
    command("git", `[ "$2" = prune ] && exit 1\nexec ${real} "$@"`);

    const run = deploy(live);
    expect(run.status).toBe(0);
    expect(run.output).toContain("::warning::");
  });

  it("keeps the Cloudflare token from the live release's install and build", () => {
    const live = release("live", ["old.js"]);
    release("new", ["new.js"]);
    build();
    const seen = join(repo, "..", "npm-env.log");
    const npm = readFileSync(join(bin, "npm"), "utf8");
    command("npm", `env >> "${seen}"\n${npm}`);

    deploy(live, { CLOUDFLARE_API_TOKEN: "test-token" });
    expect(readFileSync(seen, "utf8")).toContain("LIVE_SHA=");
    expect(readFileSync(seen, "utf8")).not.toContain("test-token");
  });

  it("leaves no second checkout behind", () => {
    const live = release("live", ["old.js"]);
    release("new", ["new.js"]);
    build();
    deploy(live);

    expect(git("worktree", "list").split("\n")).toHaveLength(1);
    expect(readdirSync(repo).sort()).toEqual([
      ".git",
      "assets.txt",
      "dist",
      "worker.txt",
    ]);
  });
});
