import { describe, expect, it } from "vitest";
import { securityHeaders } from "./securityHeaders";

describe("securityHeaders", () => {
  const headers = securityHeaders("nonce-under-test");

  it("never lets the browser keep or reuse a stale document", () => {
    const cache = headers["Cache-Control"];
    expect(cache).toContain("max-age=0");
    expect(cache).toContain("must-revalidate");
    expect(cache).not.toContain("stale-while-revalidate");
    expect(cache).not.toContain("s-maxage");
  });

  it("carries the request's nonce in the script policy", () => {
    expect(headers["Content-Security-Policy"]).toContain(
      "script-src 'self' 'nonce-nonce-under-test'",
    );
  });

  it("keeps the page out of frames and off plain HTTP", () => {
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Content-Security-Policy"]).toContain(
      "frame-ancestors 'none'",
    );
    expect(headers["Strict-Transport-Security"]).toMatch(/^max-age=\d+/);
  });
});
