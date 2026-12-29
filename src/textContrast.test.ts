import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The copy sits next to a bright, moving wireframe, where a gray that passes
 * WCAG AA still reads as faded. These floors are the page's own, above AA.
 */
const SRC = join(process.cwd(), "src");
const STAGE = "#05070a";
const css = readFileSync(join(SRC, "styles.css"), "utf8");

const token = (name: string): string => {
  const value = new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})\\b`, "i").exec(
    css,
  )?.[1];
  if (!value) throw new Error(`--color-${name} is not a hex colour`);
  return value;
};

const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const onStage = (hex: string): number =>
  (luminance(hex) + 0.05) / (luminance(STAGE) + 0.05);

describe("text contrast over the city", () => {
  it.each([
    ["text-primary", 16],
    ["text-secondary", 12],
    ["text-muted", 8],
  ])("%s is at least %i:1 on the stage colour", (name, floor) => {
    expect(onStage(token(name))).toBeGreaterThanOrEqual(floor);
  });

  it("keeps the three levels apart", () => {
    const [primary, secondary, muted] = [
      "text-primary",
      "text-secondary",
      "text-muted",
    ].map((name) => onStage(token(name)));
    expect(primary).toBeGreaterThan(secondary * 1.2);
    expect(secondary).toBeGreaterThan(muted * 1.2);
  });

  it("does not dim cyan text below 80 %", () => {
    const dimmed = readdirSync(SRC, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".tsx"))
      .flatMap((file) =>
        [
          ...readFileSync(join(SRC, file), "utf8").matchAll(
            /text-accent\/(\d+)/g,
          ),
        ]
          .filter((match) => Number(match[1]) < 80)
          .map((match) => `${file}: ${match[0]}`),
      );
    expect(dimmed).toEqual([]);
  });
});
