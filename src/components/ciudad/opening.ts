/** ciudad/opening.ts — Where a viewer frame's camera waits when it opens. */
import type { ViewerState } from "@alberthiggs/ciudad-viewer";

export type Opening = Pick<ViewerState, "t" | "yaw" | "pitch" | "zoom">;

/**
 * The view the page itself opens with: the start of the line, the avenue
 * straight up the frame, the Ángel's column in the middle of it and the towers
 * beyond. The flight's own pose, with none of the viewer's tilt or approach
 * (VIEWER_PITCH, VIEWER_ZOOM).
 */
export const PAGE_OPENING: Opening = { t: 0, yaw: 0, pitch: 0, zoom: 1 };
