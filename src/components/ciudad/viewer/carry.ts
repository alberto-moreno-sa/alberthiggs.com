/** ciudad/viewer/carry.ts — The view the page's frame hands to /visor. */
import { ciudadStore, type ViewerState } from "@alberthiggs/ciudad-viewer";

export type CarriedView = Pick<
  ViewerState,
  "t" | "pan" | "yaw" | "pitch" | "zoom"
>;

let carried: CarriedView | null = null;

/** Keep what the frame looks at, if it has the camera. */
export const carryView = (): void => {
  const { active, t, pan, yaw, pitch, zoom } = ciudadStore.getViewer();
  carried = active ? { t, pan, yaw, pitch, zoom } : null;
};

/** The view that was kept; only once. */
export const takeView = (): CarriedView | null => {
  const view = carried;
  carried = null;
  return view;
};
