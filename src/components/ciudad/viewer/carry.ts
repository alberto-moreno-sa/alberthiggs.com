import { ciudadStore, type ViewerState } from "@alberthiggs/ciudad-viewer";

type CarriedView = Pick<ViewerState, "t" | "pan" | "yaw" | "pitch" | "zoom">;

let carried: CarriedView | null = null;

export const carryView = (): void => {
  const { active, t, pan, yaw, pitch, zoom } = ciudadStore.getViewer();
  carried = active ? { t, pan, yaw, pitch, zoom } : null;
};

/** Returned once, then cleared. */
export const takeView = (): CarriedView | null => {
  const view = carried;
  carried = null;
  return view;
};
