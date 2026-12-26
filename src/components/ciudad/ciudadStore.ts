/**
 * ciudad/ciudadStore.ts — Scroll progress and load state, outside React.
 *
 * The scroll listener writes progress here on every frame and the canvas
 * reads it inside its own render loop; neither goes through React. The HUD
 * subscribes to the coarse slices that actually change what it shows — the
 * nearest station index and the tile count — so it re-renders a few dozen
 * times over a whole scroll instead of sixty times a second.
 */
import { useSyncExternalStore } from "react";
import { stationIndex, type FlightPath } from "./corridor";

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

const INITIAL_LOAD: LoadState = {
  source: "none",
  tiles: 0,
  total: 0,
  bytes: 0,
  ready: false,
  lost: false,
};

type Listener = () => void;
const listeners = new Set<Listener>();

let progress = 0;
let station = 0;
/** 0–1: how far station 04 has the scanner on the taco (see tacoScan.ts). */
let focus = 0;
let path: FlightPath | null = null;
let load: LoadState = INITIAL_LOAD;

const emit = () => {
  for (const l of listeners) l();
};

const subscribe = (l: Listener): (() => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const ciudadStore = {
  getProgress: () => progress,
  /** Called per scroll frame; only notifies when the station changes. */
  setProgress(p: number) {
    progress = p;
    const next = path ? stationIndex(p, path.stations.length) : 0;
    if (next !== station) {
      station = next;
      emit();
    }
  },
  getFocus: () => focus,
  /**
   * Written by station 04 on every frame of its track and read by the canvas
   * inside its own loop, like progress; nothing in React subscribes to it.
   */
  setFocus(next: number) {
    focus = next;
  },
  getStation: () => station,
  getPath: () => path,
  setPath(next: FlightPath) {
    path = next;
    station = stationIndex(progress, next.stations.length);
    emit();
  },
  getLoad: () => load,
  setLoad(patch: Partial<LoadState>) {
    load = { ...load, ...patch };
    emit();
  },
  /** Canvas unmounted: drop what it owned, keep the scroll and the verdict. */
  resetCanvas() {
    path = null;
    station = 0;
    load = { ...INITIAL_LOAD, lost: load.lost };
    emit();
  },
  /** Page unmounted: back to the initial state for the next visit. */
  resetAll() {
    progress = 0;
    station = 0;
    focus = 0;
    path = null;
    load = INITIAL_LOAD;
    emit();
  },
  subscribe,
};

const serverStation = () => 0;
const serverPath = (): FlightPath | null => null;
const serverLoad = () => INITIAL_LOAD;

export const useStation = (): number =>
  useSyncExternalStore(subscribe, ciudadStore.getStation, serverStation);

export const useFlightPath = (): FlightPath | null =>
  useSyncExternalStore(subscribe, ciudadStore.getPath, serverPath);

export const useLoadState = (): LoadState =>
  useSyncExternalStore(subscribe, ciudadStore.getLoad, serverLoad);
