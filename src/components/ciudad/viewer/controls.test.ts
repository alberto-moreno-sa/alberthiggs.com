import { afterEach, describe, expect, it } from "vitest";
import {
  INITIAL_VIEWER,
  ciudadStore,
  type ViewerState,
} from "@alberthiggs/ciudad-viewer";
import { PAGE_OPENING } from "../opening";
import { openView, togglePlay } from "./controls";

const viewer = (): ViewerState => ciudadStore.getViewer();

afterEach(() => ciudadStore.resetAll());

describe("openView", () => {
  it("goes back to where the viewer opens, from anywhere over the city", () => {
    ciudadStore.setViewer({
      active: true,
      t: 0.7,
      pan: [400, -250],
      yaw: 1,
      zoom: 3,
      playing: true,
      touched: true,
    });
    openView(PAGE_OPENING);
    expect(viewer()).toMatchObject({
      ...PAGE_OPENING,
      active: true,
      pan: INITIAL_VIEWER.pan,
      playing: false,
      touched: true,
    });
  });

  it("without an opening gives the camera back to the scroll", () => {
    ciudadStore.setViewer({ active: true, t: 0.7, touched: true });
    openView();
    expect(viewer()).toMatchObject({
      t: ciudadStore.getProgress(),
      touched: false,
    });
  });
});

describe("togglePlay", () => {
  it("takes the camera back to the avenue to fly down it, and stops where it is", () => {
    ciudadStore.setViewer({ t: 0.4, pan: [400, 0], touched: true });
    togglePlay();
    expect(viewer()).toMatchObject({
      playing: true,
      t: 0.4,
      pan: INITIAL_VIEWER.pan,
    });
    togglePlay();
    expect(viewer()).toMatchObject({ playing: false, t: 0.4 });
  });

  it("starts over from the end of the line", () => {
    ciudadStore.setViewer({ t: 1 });
    togglePlay();
    expect(viewer()).toMatchObject({ playing: true, t: 0 });
  });
});
