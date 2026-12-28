import { describe, expect, it } from "vitest";
import { CITY_PRELOAD_ATTR, cityPreloadTag } from "./cityPreload";

describe("cityPreloadTag", () => {
  const tag = cityPreloadTag("n0nce");

  it("sends the city's index and its streets out with the HTML, as the viewer's own script", () => {
    expect(tag).toContain('"/data/city/index.json"');
    expect(tag).toContain('"/data/city/roads.bin"');
    expect(tag).toContain("fetch(");
  });

  it("is inline, under the request's nonce: it runs as the HTML is parsed, with no round trip and no CSP exception", () => {
    expect(tag).toMatch(/^<script nonce="n0nce">/);
    expect(tag).toMatch(/<\/script>$/);
    expect(tag).not.toContain("src=");
  });
});

describe("CITY_PRELOAD_ATTR", () => {
  it("is a data attribute, so the shell can set it on <html> without a type exception", () => {
    expect(CITY_PRELOAD_ATTR).toMatch(/^data-[a-z-]+$/);
  });
});
