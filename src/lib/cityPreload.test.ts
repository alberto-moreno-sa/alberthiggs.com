import { describe, expect, it } from "vitest";
import { cityPreloadLinks } from "./cityPreload";

describe("cityPreloadLinks", () => {
  it("sends the city's index and its streets out with the HTML", () => {
    expect(cityPreloadLinks.map((l) => l.href)).toEqual([
      "/data/city/index.json",
      "/data/city/roads.bin",
    ]);
  });

  it("matches the viewer's plain fetch, so the browser reuses the preload", () => {
    for (const link of cityPreloadLinks) {
      expect(link.rel).toBe("preload");
      expect(link.as).toBe("fetch");
      expect(link.crossOrigin).toBe("anonymous");
    }
  });
});
