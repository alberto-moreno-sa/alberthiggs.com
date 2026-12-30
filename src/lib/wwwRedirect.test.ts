import { describe, expect, it } from "vitest";
import { wwwRedirect } from "./wwwRedirect";

const target = (url: string) => wwwRedirect(url)?.headers.get("Location");

describe("wwwRedirect", () => {
  it("sends www to the site's own address, for good", () => {
    expect(wwwRedirect("https://www.alberthiggs.com/")?.status).toBe(301);
    expect(target("https://www.alberthiggs.com/")).toBe(
      "https://alberthiggs.com/",
    );
  });

  it("keeps the page and the query", () => {
    expect(target("https://www.alberthiggs.com/visor?a=1&b=2")).toBe(
      "https://alberthiggs.com/visor?a=1&b=2",
    );
  });

  it("goes straight to https", () => {
    expect(target("http://www.alberthiggs.com/visor")).toBe(
      "https://alberthiggs.com/visor",
    );
  });

  it("never leaves the site, whatever the path looks like", () => {
    const to = target("https://www.alberthiggs.com//evil.example/x") ?? "";
    expect(new URL(to).hostname).toBe("alberthiggs.com");
  });

  it("leaves every other address alone", () => {
    expect(wwwRedirect("https://alberthiggs.com/visor")).toBeUndefined();
    expect(wwwRedirect("http://localhost:5182/")).toBeUndefined();
    expect(wwwRedirect("https://www.evil.example/")).toBeUndefined();
  });
});
