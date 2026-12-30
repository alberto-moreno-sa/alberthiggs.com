import { afterEach, describe, expect, it, vi } from "vitest";
import {
  enterFullscreen,
  exitFullscreen,
  toggleFullscreen,
} from "./fullscreen";

/** A document that can go full screen, by the names given. */
const stubDocument = (over: object, root: object): void => {
  vi.stubGlobal("document", { documentElement: root, ...over });
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("full screen", () => {
  it("takes the page's root, so the controls come along", async () => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined);
    stubDocument(
      { fullscreenEnabled: true, fullscreenElement: null },
      { requestFullscreen },
    );
    await enterFullscreen();
    expect(requestFullscreen).toHaveBeenCalledOnce();
  });

  it("asks for nothing where it cannot be done, as on an iPhone", async () => {
    const requestFullscreen = vi.fn();
    stubDocument({}, { requestFullscreen });
    await enterFullscreen();
    expect(requestFullscreen).not.toHaveBeenCalled();
  });

  it("goes by Safari's old names", async () => {
    const webkitRequestFullscreen = vi.fn();
    stubDocument(
      { webkitFullscreenEnabled: true, webkitFullscreenElement: null },
      { webkitRequestFullscreen },
    );
    await enterFullscreen();
    expect(webkitRequestFullscreen).toHaveBeenCalledOnce();
  });

  it("leaves the viewer working when the browser refuses", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    stubDocument(
      { fullscreenEnabled: true, fullscreenElement: null },
      { requestFullscreen: vi.fn().mockRejectedValue(new TypeError("no")) },
    );
    await expect(enterFullscreen()).resolves.toBeUndefined();
  });

  it("toggles back out, and leaves alone what is not full screen", async () => {
    const exit = vi.fn().mockResolvedValue(undefined);
    stubDocument(
      { fullscreenEnabled: true, fullscreenElement: {}, exitFullscreen: exit },
      {},
    );
    await toggleFullscreen();
    expect(exit).toHaveBeenCalledOnce();
    stubDocument({ fullscreenElement: null, exitFullscreen: exit }, {});
    await exitFullscreen();
    expect(exit).toHaveBeenCalledOnce();
  });
});
