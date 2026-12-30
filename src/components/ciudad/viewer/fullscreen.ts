/**
 * ciudad/viewer/fullscreen.ts — The whole screen, not just the window.
 *
 * The page's root goes full screen, not the canvas, so the readout and the
 * controls come along, and so it lasts from the page's "Open full screen" to
 * the viewer it opens. An iPhone lets only videos do this: there the viewer
 * fills the window, and offers nothing it cannot do.
 */
import { useSyncExternalStore } from "react";

/** Safari's names, before 16.4. */
interface WebkitDocument extends Document {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
}
interface WebkitElement extends HTMLElement {
  webkitRequestFullscreen?: () => void;
}

const EVENTS = ["fullscreenchange", "webkitfullscreenchange"] as const;

const isPossible = (): boolean => {
  const d = document as WebkitDocument;
  return Boolean(d.fullscreenEnabled ?? d.webkitFullscreenEnabled);
};

const isOn = (): boolean => {
  const d = document as WebkitDocument;
  return Boolean(d.fullscreenElement ?? d.webkitFullscreenElement);
};

/** Only from a press: a browser refuses anything else. */
export const enterFullscreen = async (): Promise<void> => {
  if (!isPossible() || isOn()) return;
  const root = document.documentElement as WebkitElement;
  try {
    if (root.requestFullscreen)
      await root.requestFullscreen({ navigationUI: "hide" });
    else root.webkitRequestFullscreen?.();
  } catch (err: unknown) {
    // Refused by the browser or its owner: the viewer still fills the window.
    console.info("[ciudad] full screen refused:", err);
  }
};

export const exitFullscreen = async (): Promise<void> => {
  if (!isOn()) return;
  const d = document as WebkitDocument;
  try {
    if (d.exitFullscreen) await d.exitFullscreen();
    else d.webkitExitFullscreen?.();
  } catch (err: unknown) {
    // It had just ended by itself, with Escape.
    console.info("[ciudad] full screen was already over:", err);
  }
};

const subscribe = (notify: () => void): (() => void) => {
  for (const e of EVENTS) document.addEventListener(e, notify);
  return () => {
    for (const e of EVENTS) document.removeEventListener(e, notify);
  };
};
const never = () => () => {};
const no = () => false;

export const useFullscreen = (): { possible: boolean; on: boolean } => ({
  possible: useSyncExternalStore(never, isPossible, no),
  on: useSyncExternalStore(subscribe, isOn, no),
});

export const toggleFullscreen = (): Promise<void> =>
  isOn() ? exitFullscreen() : enterFullscreen();
