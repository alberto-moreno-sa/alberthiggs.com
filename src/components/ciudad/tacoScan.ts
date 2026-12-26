/**
 * ciudad/tacoScan.ts — The maths of station 04's scan.
 *
 * The drawing is the home's TacoVisual, untouched; what this page adds is the
 * way it is revealed (left to right, cold, under a scan line), the ring it
 * sits in, the readout beside it and how much the city dims while the camera
 * holds. Pure functions, so the SVG, the station and the canvas all compute
 * the same numbers and vitest can pin them.
 */
import type { CSSProperties } from "react";
import {
  TACO_COMPLETE_AT,
  TACO_LAYERS,
  activeLayerIndex,
  layerOpacity,
  layerTranslateY,
} from "~/components/taco/layers";

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** A CSS number without floating-point noise: 3 decimals, no trailing zeros. */
const css = (v: number): string => String(Math.round(v * 1000) / 1000);

// ── Readout ─────────────────────────────────────────────────────────────────

const two = (n: number): string => String(n).padStart(2, "0");

/** "SCAN 62 % · CAPA 04 / 05": the line under the copy, in the HUD's voice. */
export const readout = (progress: number): string =>
  `SCAN ${Math.round(progress * 100)} % · CAPA ${two(activeLayerIndex(progress) + 1)} / ${two(TACO_LAYERS.length)}`;

// ── Scan line ───────────────────────────────────────────────────────────────

/** Bed x of the scan line at frontier 0 and 1 (viewBox 0 0 400 400). */
export const SCAN_X0 = 52;
export const SCAN_X1 = 348;

/**
 * The reveal fraction of the layer that is mid-reveal, or null when none is
 * (between layers, before the first, after the last) or the taco is complete.
 */
export const scanFrontier = (progress: number): number | null => {
  if (progress >= TACO_COMPLETE_AT) return null;
  for (const layer of TACO_LAYERS) {
    const r = layerOpacity(progress, layer.threshold);
    if (r > 0 && r < 1) return r;
  }
  return null;
};

export const scanX = (frontier: number): number =>
  SCAN_X0 + (SCAN_X1 - SCAN_X0) * frontier;

// ── Reveal ──────────────────────────────────────────────────────────────────

/**
 * The scan reveal for one layer: hidden before its threshold, then drawn left
 * to right as it rises the home's 20 px, cold (sepia pushed to cyan, brighter)
 * and warming as it materialises. Once arrived it is exactly the home's
 * settled style, so at progress 1 the taco is the home's drawing.
 */
export const tintStyle = (
  progress: number,
  threshold: number,
): CSSProperties => {
  const r = layerOpacity(progress, threshold);
  const s = 1 - r;
  const transform = `translateY(${css(layerTranslateY(progress, threshold))}px)`;
  if (s <= 0.0005) return { opacity: 1, transform };
  return {
    opacity: r > 0 ? 1 : 0,
    transform,
    clipPath: `inset(-20px ${css(s * 100)}% -20px -20px)`,
    filter: `sepia(${css(s)}) hue-rotate(${css(150 * s)}deg) saturate(${css(1 + 1.2 * s)}) brightness(${css(1 + 0.7 * s)})`,
  };
};

// ── City dim ────────────────────────────────────────────────────────────────

/** Share of the track over which the focus ramps in, and out again. */
export const FOCUS_RAMP = 0.1;
/** How much of the city's line opacity the taco takes at full focus. */
export const CITY_DIM = 0.62;

const smoothstep = (v: number): number => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};

/**
 * 0→1 over the first tenth of the track, 1→0 over the last: the scanner
 * focusing on the taco while the camera holds.
 */
export const focusRamp = (progress: number): number =>
  smoothstep(Math.min(progress / FOCUS_RAMP, (1 - progress) / FOCUS_RAMP));

/** Factor CityCanvas applies to EDGE_OPACITY and GROUND_OPACITY. */
export const cityDim = (focus: number): number => 1 - CITY_DIM * clamp01(focus);

// ── Ring ────────────────────────────────────────────────────────────────────

/** Degrees the ring turns over the whole track. */
export const RING_TURN = 60;

export const ringRotation = (progress: number): number =>
  clamp01(progress) * RING_TURN;

const BED_C = 200;
const TICK_OUTER = 184;

/** Two decimals, no trailing zeros: path data stays short. */
const px = (v: number): string => String(Math.round(v * 100) / 100);

/**
 * Tick marks every 5° from r 180 to 184, longer every 30° (176) and 90°
 * (170), clockwise from twelve o'clock, as one path.
 */
export const tickPath = (): string => {
  const parts: string[] = [];
  for (let a = 0; a < 360; a += 5) {
    const r = a % 90 === 0 ? 170 : a % 30 === 0 ? 176 : 180;
    const t = (a * Math.PI) / 180;
    const sx = Math.sin(t);
    const cy = Math.cos(t);
    parts.push(
      `M${px(BED_C + sx * r)} ${px(BED_C - cy * r)}L${px(BED_C + sx * TICK_OUTER)} ${px(BED_C - cy * TICK_OUTER)}`,
    );
  }
  return parts.join("");
};
