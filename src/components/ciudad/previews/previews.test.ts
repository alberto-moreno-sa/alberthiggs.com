import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { activeCard } from "./activeCard";
import { MIN_FONT, label } from "./brush";
import { loadKit } from "./kit";
import { loadLidar } from "./lidar";
import { loadPlatform } from "./platform";
import { previewFor } from "./registry";
import type { Draw } from "./scene";
import { siteScene } from "./site";
import { loadSync } from "./sync";

const CITY = join(
  process.cwd(),
  "node_modules/@alberthiggs/ciudad-viewer/data/city",
);

/** The frame beside the cards at 1180, 1280, 1440 and 2000; the card of a tablet and of phones 390, 360 and 320 wide. */
const SIZES = [
  [378, 274],
  [414, 298],
  [574, 438],
  [638, 494],
  [592, 296],
  [340, 272],
  [310, 248],
  [270, 216],
] as const;

interface Text {
  text: string;
  left: number;
  right: number;
  y: number;
  size: number;
}

/** A 2D context that draws nothing and remembers what it was asked. */
const recorder = () => {
  const texts: Text[] = [];
  const bad: string[] = [];
  const scales = [1];
  const state: Record<string, unknown> = {
    font: "",
    textAlign: "left",
    globalAlpha: 1,
  };
  const check = (name: string, args: unknown[]) => {
    if (args.some((a) => typeof a === "number" && !Number.isFinite(a)))
      bad.push(`${name}(${args.join(", ")})`);
  };
  const ctx = new Proxy(state, {
    get: (target, name: string) => {
      if (name in target) return target[name];
      return (...args: unknown[]) => {
        check(name, args);
        if (name === "save") scales.push(scales[scales.length - 1]);
        if (name === "restore") scales.pop();
        if (name === "scale")
          scales.push((scales.pop() ?? 1) * (args[0] as number));
        if (name === "createLinearGradient") return { addColorStop: () => {} };
        if (name === "fillText") {
          const [text, x, y] = args as [string, number, number];
          const size = Number(/([\d.]+)px/.exec(String(target.font))?.[1]);
          const width = text.length * size * 0.6;
          const shift = { left: 0, center: 0.5, right: 1 }[
            target.textAlign as "left" | "center" | "right"
          ];
          const left = x - width * shift;
          const by = scales[scales.length - 1];
          texts.push({
            text,
            left: left * by,
            right: (left + width) * by,
            y: y * by,
            size: size * by,
          });
        }
      };
    },
    set: (target, name: string, value: unknown) => {
      if (
        name === "globalAlpha" &&
        !((value as number) >= 0 && (value as number) <= 1)
      )
        bad.push(`globalAlpha = ${String(value)}`);
      target[name] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, texts, bad, depth: () => scales.length - 1 };
};

describe("previewFor", () => {
  const url = (repo: string) => `https://github.com/alberto-moreno-sa/${repo}`;

  it("knows a preview by its repository, whatever the CMS calls the project", () => {
    for (const repo of [
      "cdmx-lidar",
      "alberthiggs.com",
      "frontend-platform",
      "github-cms-sync",
      "go-service-kit",
    ])
      expect(previewFor(url(repo)), repo).not.toBeNull();
    expect(previewFor(`${url("go-service-kit")}/`)).toBe(
      previewFor(url("go-service-kit")),
    );
  });

  it("has none for a project it was not drawn for", () => {
    expect(previewFor(url("a-new-one"))).toBeNull();
    expect(previewFor("not a url")).toBeNull();
    expect(previewFor(undefined)).toBeNull();
  });
});

describe("activeCard", () => {
  const tops = [100, 700, 1300];

  it("is the card the line crosses, the one above it in a gap", () => {
    expect(activeCard(tops, 400)).toBe(0);
    expect(activeCard(tops, 699)).toBe(0);
    expect(activeCard(tops, 700)).toBe(1);
    expect(activeCard(tops, 5000)).toBe(2);
  });

  it("stays on the first before the line reaches any", () => {
    expect(activeCard(tops, 0)).toBe(0);
    expect(activeCard([], 0)).toBe(0);
  });
});

describe("label", () => {
  it("shrinks to its room, then cuts, and is never smaller than the floor", () => {
    const { ctx, texts } = recorder();
    label(ctx, "frontend-platform", 0, 0, { size: 12, max: 200 });
    label(ctx, "frontend-platform", 0, 0, { size: 12, max: 100 });
    label(ctx, "frontend-platform", 0, 0, { size: 12, max: 54 });
    expect(texts[0].size).toBe(12);
    expect(texts[1].text).toBe("frontend-platform");
    expect(texts[1].size).toBeCloseTo(9.8, 1);
    expect(texts[2]).toMatchObject({ text: "frontend-…", size: MIN_FONT });
  });
});

describe("scenes", () => {
  const scenes = new Map<string, Draw>();

  beforeAll(async () => {
    vi.stubGlobal("fetch", async (url: string) => {
      const file = await readFile(join(CITY, url.split("/").at(-1) ?? ""));
      return new Response(new Uint8Array(file));
    });
    const image = { width: 720, height: 3600 } as HTMLImageElement;
    scenes.set("lidar", await loadLidar());
    scenes.set("site", siteScene({ desktop: image, phone: image }));
    scenes.set("platform", await loadPlatform());
    scenes.set("sync", await loadSync());
    scenes.set("kit", await loadKit());
  });
  afterAll(() => vi.unstubAllGlobals());

  it.each(["lidar", "site", "platform", "sync", "kit"])(
    "%s stays readable and inside its frame at every size and moment",
    (name) => {
      const draw = scenes.get(name);
      if (!draw) throw new Error(`no scene ${name}`);
      for (const [w, h] of SIZES)
        for (let t = 0; t < 26; t += 0.35) {
          const { ctx, texts, bad, depth } = recorder();
          draw(ctx, w, h, t);
          const at = `${name} ${w}x${h} t=${t.toFixed(2)}`;
          expect(bad, at).toEqual([]);
          expect(depth(), at).toBe(0);
          for (const text of texts) {
            const what = `${at} "${text.text}"`;
            // Only the narrowest phone gets the drawing scaled down.
            expect(text.size, what).toBeGreaterThanOrEqual(
              w < 300 ? 8 : MIN_FONT,
            );
            expect(text.left, what).toBeGreaterThanOrEqual(0);
            expect(text.right, what).toBeLessThanOrEqual(w);
            expect(text.y, what).toBeGreaterThan(0);
            expect(text.y, what).toBeLessThanOrEqual(h);
            const under = texts.find(
              (other) =>
                other !== text &&
                Math.abs(other.y - text.y) < text.size * 0.75 &&
                other.left < text.right - 0.5 &&
                text.left < other.right - 0.5,
            );
            expect(under?.text, `${what} is written over`).toBeUndefined();
          }
        }
    },
  );

  it("measures the real towers around Torre Mayor", () => {
    const { ctx, texts } = recorder();
    scenes.get("lidar")?.(ctx, 574, 438, 8);
    const said = texts.map((text) => text.text);
    expect(said).toContain("Torre Mayor");
    expect(said).toContain("221.7 m");
  });
});
