/**
 * ciudad/ciudadStore.ts — Scroll progress, the viewer and load state, outside
 * React.
 *
 * The scroll listener writes progress here on every frame and the canvas
 * reads it inside its own render loop; neither goes through React. The HUD
 * subscribes to the coarse slices that actually change what it shows — the
 * nearest station index and the tile count — so it re-renders a few dozen
 * times over a whole scroll instead of sixty times a second. Station 04's
 * frame writes the viewer here (its playhead, orbit and zoom); while it is
 * active the camera follows the viewer's `t` instead of the scroll. The
 * canvas writes back what it finds in the tiles (the landmarks), what is
 * under the cursor (the hover), which the frame's labels show, and how much
 * traffic it put on the streets, which the HUD counts.
 */
import { useSyncExternalStore } from "react";
import { stationIndex, type FlightPath } from "./corridor";
import type { Landmark } from "./landmarks";
import { INITIAL_VIEWER, clamp01, type ViewerState } from "./viewer";

export type TileSource = "none" | "lidar" | "sample";

export interface LoadState {
  source: TileSource;
  /** tiles on screen so far */
  tiles: number;
  /** tiles the source holds */
  total: number;
  /** bytes of tile data drawn so far */
  bytes: number;
  /** the canvas has painted at least one tile */
  ready: boolean;
  /**
   * The stage cannot be drawn any more — the WebGL context was lost, the
   * renderer threw, or the canvas chunk failed to load — and the page should
   * stay on the card. Survives `resetCanvas()` on purpose: clearing it there
   * would remount the canvas and start the whole failure over.
   */
  lost: boolean;
}

/** The cursor over the viewer's frame, in viewport pixels and in clip space. */
export interface PointerState {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

/** Where station 04's frame is on screen, in viewport pixels; null while it is not. */
export interface FrameRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The building under the cursor, as the tile describes it. */
export interface HoverState {
  name: string | null;
  /** measured height, metres */
  h: number;
  /** footprint, m² */
  a: number;
  use: string | null;
  /** viewport pixels */
  x: number;
  y: number;
}

/** What the traffic simulation put on the streets; null until roads.bin has landed. */
export interface TrafficSummary {
  vehicles: number;
  people: number;
  /** kilometres of street in the graph */
  km: number;
}

const INITIAL_LOAD: LoadState = {
  source: "none",
  tiles: 0,
  total: 0,
  bytes: 0,
  ready: false,
  lost: false,
};

const NO_LANDMARKS: Landmark[] = [];

type Listener = () => void;
const listeners = new Set<Listener>();

let progress = 0;
let station = 0;
/** 0–1: how far station 02 has the scanner on the taco (see tacoScan.ts). */
let focus = 0;
let path: FlightPath | null = null;
let load: LoadState = INITIAL_LOAD;
let viewer: ViewerState = INITIAL_VIEWER;
let landmarks: Landmark[] = NO_LANDMARKS;
let pointer: PointerState | null = null;
let hover: HoverState | null = null;
let frame: FrameRect | null = null;
let traffic: TrafficSummary | null = null;

const emit = () => {
  for (const l of listeners) l();
};

const subscribe = (l: Listener): (() => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** Where along the flight line the camera should be: the viewer's playhead while it has the camera, else the scroll. */
const flightT = (): number => (viewer.active ? viewer.t : progress);

/** Recompute the HUD's station; true when it changed. */
const syncStation = (): boolean => {
  const next = path ? stationIndex(flightT(), path.stations.length) : 0;
  if (next === station) return false;
  station = next;
  return true;
};

export const ciudadStore = {
  getProgress: () => progress,
  /**
   * Called per scroll frame. Notifies when the station changes, and while the
   * viewer has the camera but the visitor has not taken it yet, when the
   * scroll moves its playhead too, so entering the frame is not a cut.
   */
  setProgress(p: number) {
    progress = p;
    const drives = viewer.active && !viewer.touched;
    if (drives) viewer = { ...viewer, t: p };
    if (syncStation() || drives) emit();
  },
  getFlightT: flightT,
  getFocus: () => focus,
  /**
   * Written by station 02 on every frame of its track and read by the canvas
   * inside its own loop, like progress; nothing in React subscribes to it.
   */
  setFocus(next: number) {
    focus = next;
  },
  getStation: () => station,
  getPath: () => path,
  setPath(next: FlightPath) {
    path = next;
    syncStation();
    emit();
  },
  getViewer: () => viewer,
  /** The frame has come on screen: take the camera where the scroll left it. */
  activateViewer() {
    viewer = { ...INITIAL_VIEWER, active: true, t: progress };
    syncStation();
    emit();
  },
  /** The frame has gone: back to the scroll, wherever the visitor left the line. */
  deactivateViewer() {
    if (!viewer.active) return;
    viewer = { ...viewer, active: false, playing: false };
    pointer = null;
    if (hover) hover = null;
    syncStation();
    emit();
  },
  /** Written by the frame's controls and by the canvas while it plays. */
  setViewer(patch: Partial<ViewerState>) {
    viewer = { ...viewer, ...patch, t: clamp01(patch.t ?? viewer.t) };
    syncStation();
    emit();
  },
  getLandmarks: () => landmarks,
  /** The canvas found these in a tile; each id lands once. */
  addLandmarks(found: Landmark[]) {
    const fresh = found.filter((f) => !landmarks.some((l) => l.id === f.id));
    if (fresh.length === 0) return;
    landmarks = [...landmarks, ...fresh];
    emit();
  },
  getFrame: () => frame,
  /** Written by useVeilHole every frame the window is open; read by the canvas when it places labels. */
  setFrame(next: FrameRect | null) {
    frame = next;
  },
  getPointer: () => pointer,
  /** Written by the frame on pointer moves; read by the canvas when it picks. */
  setPointer(next: PointerState | null) {
    pointer = next;
  },
  getHover: () => hover,
  setHover(next: HoverState | null) {
    if (next === hover) return;
    hover = next;
    emit();
  },
  getLoad: () => load,
  setLoad(patch: Partial<LoadState>) {
    load = { ...load, ...patch };
    emit();
  },
  getTraffic: () => traffic,
  setTraffic(next: TrafficSummary | null) {
    traffic = next;
    emit();
  },
  /** Canvas unmounted: drop what it owned, keep the scroll and the verdict. */
  resetCanvas() {
    path = null;
    station = 0;
    viewer = INITIAL_VIEWER;
    landmarks = NO_LANDMARKS;
    pointer = null;
    hover = null;
    frame = null;
    traffic = null;
    load = { ...INITIAL_LOAD, lost: load.lost };
    emit();
  },
  /** Page unmounted: back to the initial state for the next visit. */
  resetAll() {
    progress = 0;
    station = 0;
    focus = 0;
    path = null;
    viewer = INITIAL_VIEWER;
    landmarks = NO_LANDMARKS;
    pointer = null;
    hover = null;
    frame = null;
    traffic = null;
    load = INITIAL_LOAD;
    emit();
  },
  subscribe,
};

const serverStation = () => 0;
const serverPath = (): FlightPath | null => null;
const serverLoad = () => INITIAL_LOAD;
const serverViewer = () => INITIAL_VIEWER;
const serverLandmarks = () => NO_LANDMARKS;
const serverHover = (): HoverState | null => null;
const serverTraffic = (): TrafficSummary | null => null;

export const useStation = (): number =>
  useSyncExternalStore(subscribe, ciudadStore.getStation, serverStation);

export const useFlightPath = (): FlightPath | null =>
  useSyncExternalStore(subscribe, ciudadStore.getPath, serverPath);

export const useLoadState = (): LoadState =>
  useSyncExternalStore(subscribe, ciudadStore.getLoad, serverLoad);

export const useViewer = (): ViewerState =>
  useSyncExternalStore(subscribe, ciudadStore.getViewer, serverViewer);

export const useLandmarks = (): Landmark[] =>
  useSyncExternalStore(subscribe, ciudadStore.getLandmarks, serverLandmarks);

export const useHover = (): HoverState | null =>
  useSyncExternalStore(subscribe, ciudadStore.getHover, serverHover);

export const useTraffic = (): TrafficSummary | null =>
  useSyncExternalStore(subscribe, ciudadStore.getTraffic, serverTraffic);
