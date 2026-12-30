import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { STATIONS } from "../copy";
import { MetroMenu } from "./MetroMenu";
import { PICTOGRAMS } from "./pictograms";
import { rideAt, type Span } from "./ride";

/** Three sections of 1000, 500 and 2000 px, the first one starting at `top`. */
const page = (top: number): Span[] => [
  { top, height: 1000 },
  { top: top + 1000, height: 500 },
  { top: top + 1500, height: 2000 },
];

describe("rideAt", () => {
  it("waits at the first stop, with none lit, while the hero is on screen", () => {
    expect(rideAt(page(900), 360)).toEqual({ stop: -1, progress: 0 });
  });

  it("lights a stop as soon as its section reaches the line", () => {
    expect(rideAt(page(360), 360)).toEqual({ stop: 0, progress: 0 });
    expect(rideAt(page(-640), 360)).toEqual({ stop: 1, progress: 0.5 });
  });

  it("runs from one stop to the next as the section goes by, whatever its length", () => {
    expect(rideAt(page(-140), 360)).toEqual({ stop: 0, progress: 0.25 });
    expect(rideAt(page(-890), 360)).toEqual({ stop: 1, progress: 0.75 });
  });

  it("never goes backwards or jumps while the page scrolls down", () => {
    let last = 0;
    for (let top = 900; top > -3500; top -= 7) {
      const { progress } = rideAt(page(top), 360);
      expect(progress).toBeGreaterThanOrEqual(last);
      expect(progress - last).toBeLessThan(0.02);
      last = progress;
    }
  });

  it("ends at the last stop and stays there", () => {
    expect(rideAt(page(-1140), 360)).toEqual({ stop: 2, progress: 1 });
    expect(rideAt(page(-3000), 360)).toEqual({ stop: 2, progress: 1 });
  });

  it("does not run past the next stop over a gap between sections", () => {
    const gap: Span[] = [
      { top: -500, height: 100 },
      { top: 800, height: 100 },
    ];
    expect(rideAt(gap, 360)).toEqual({ stop: 0, progress: 1 });
  });
});

describe("MetroMenu", () => {
  const html = renderToStaticMarkup(
    createElement(MetroMenu, { firstName: "Alberto", lastName: "Moreno" }),
  );

  it("is there before any script runs: a link to every section, in page order", () => {
    const links = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    expect(links).toEqual(["portada", ...STATIONS.map((s) => s.id)]);
  });

  it("names every stop and says what is in it", () => {
    for (const { label, hint } of STATIONS) {
      expect(html).toContain(`>${label}</span>`);
      expect(html).toContain(`>${hint}</span>`);
    }
  });

  it("draws a pictogram of its own for every stop", () => {
    const drawn = STATIONS.map((s) => PICTOGRAMS[s.id]);
    for (const d of drawn) expect(d).toMatch(/^M/);
    expect(new Set(drawn).size).toBe(STATIONS.length);
  });

  it("leaves the name to the hero while the hero is on screen", () => {
    const slot = html.slice(0, html.indexOf('href="#portada"'));
    expect(slot).toMatch(/class="[^"]*\binvisible\b/);
  });

  it("lights no stop until the page says where it is", () => {
    expect(html).not.toContain("aria-current");
  });
});
