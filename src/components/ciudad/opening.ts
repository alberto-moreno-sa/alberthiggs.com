import type { ViewerState } from "@alberthiggs/ciudad-viewer";

export type Opening = Pick<ViewerState, "t" | "yaw" | "pitch" | "zoom">;

export const PAGE_OPENING: Opening = { t: 0, yaw: 0, pitch: 0, zoom: 1 };
