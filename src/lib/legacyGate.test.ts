import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import {
  GATE_SCRIPT,
  LEGACY_CLASS,
  LEGACY_FLAG,
  legacyGateTag,
} from "./legacyGate";

/** A browser, as far as the gate looks: the globals it tests and the document it marks. */
const browser = (floor: {
  layers?: boolean;
  property?: boolean;
  colorMix?: boolean;
  ranges?: boolean;
}) => {
  const sandbox: Record<string, unknown> = {
    document: { documentElement: { className: "dark" } },
    CSS: {
      supports: (_p: string, v: string) =>
        v.startsWith("color-mix") ? floor.colorMix !== false : false,
    },
    matchMedia: (q: string) => ({
      matches: q.includes(">=") ? floor.ranges !== false : true,
    }),
  };
  if (floor.layers !== false) sandbox.CSSLayerBlockRule = class {};
  if (floor.property !== false) sandbox.CSSPropertyRule = class {};
  sandbox.window = sandbox;
  return sandbox;
};

const marked = (sandbox: Record<string, unknown>) =>
  (sandbox.document as { documentElement: { className: string } })
    .documentElement.className;

describe("legacy gate", () => {
  it("leaves a browser that meets the floor alone", () => {
    const b = browser({});
    runInNewContext(GATE_SCRIPT, b);
    expect(marked(b)).toBe("dark");
    expect(b[LEGACY_FLAG]).toBeUndefined();
  });

  it.each([
    ["cascade layers", { layers: false }],
    ["@property", { property: false }],
    ["color-mix()", { colorMix: false }],
    ["media-query ranges", { ranges: false }],
  ])("marks a browser without %s", (_what, floor) => {
    const b = browser(floor);
    runInNewContext(GATE_SCRIPT, b);
    expect(marked(b)).toBe(`dark ${LEGACY_CLASS}`);
    expect(b[LEGACY_FLAG]).toBe(true);
  });

  it("marks a browser where the checks themselves throw", () => {
    // No CSS object at all, no matchMedia: an old WebView.
    const b: Record<string, unknown> = {
      document: { documentElement: { className: "" } },
    };
    b.window = b;
    runInNewContext(GATE_SCRIPT, b);
    expect(marked(b)).toBe(` ${LEGACY_CLASS}`);
  });

  it("is ES5, so the browsers it is for can parse it", () => {
    expect(GATE_SCRIPT).not.toMatch(/=>|`|\b(?:const|let|class)\b/);
    expect(GATE_SCRIPT).not.toContain("</script");
  });

  it("goes out under the request's nonce", () => {
    expect(legacyGateTag("n-1")).toBe(
      `<script nonce="n-1">${GATE_SCRIPT}</script>`,
    );
  });
});
