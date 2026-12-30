import { afterEach, describe, expect, it } from "vitest";
import { ciudadStore } from "@alberthiggs/ciudad-viewer";
import { carryView, takeView } from "./carry";

afterEach(() => {
  takeView();
  ciudadStore.resetAll();
});

describe("the view the frame hands over", () => {
  it("outlives the page it was taken from, and is given once", () => {
    const view = { t: 0.4, pan: [300, -80] as const, yaw: 1, pitch: 0.2 };
    ciudadStore.activateViewer();
    ciudadStore.setViewer({ ...view, pan: [300, -80], zoom: 2, touched: true });
    carryView();
    ciudadStore.resetAll();
    expect(takeView()).toEqual({ ...view, zoom: 2 });
    expect(takeView()).toBeNull();
  });

  it("is nothing while the scroll has the camera", () => {
    ciudadStore.setViewer({ t: 0.4, zoom: 2 });
    carryView();
    expect(takeView()).toBeNull();
  });
});
