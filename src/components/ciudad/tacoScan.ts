import type { CSSProperties } from "react";
import {
  TACO_COMPLETE_AT,
  TACO_LAYERS,
  activeLayerIndex,
  layerOpacity,
  layerTranslateY,
} from "~/components/taco/layers";

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

const css = (v: number): string => String(Math.round(v * 1000) / 1000);

const two = (n: number): string => String(n).padStart(2, "0");

/** "SCAN 62 % · LAYER 04 / 05" */
export const readout = (progress: number): string =>
  `SCAN ${Math.round(progress * 100)} % · LAYER ${two(activeLayerIndex(progress) + 1)} / ${two(TACO_LAYERS.length)}`;

/** x of the scan line at 0 and 1, in a 400 viewBox. */
export const SCAN_X0 = 52;
export const SCAN_X1 = 348;

/** Null when no layer is mid-reveal. */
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

/** Share of the track. */
export const FOCUS_RAMP = 0.1;

const smoothstep = (v: number): number => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};

export const focusRamp = (progress: number): number =>
  smoothstep(Math.min(progress / FOCUS_RAMP, (1 - progress) / FOCUS_RAMP));

/** degrees */
export const RING_TURN = 60;

export const ringRotation = (progress: number): number =>
  clamp01(progress) * RING_TURN;

const BED_C = 200;
const TICK_OUTER = 184;

const px = (v: number): string => String(Math.round(v * 100) / 100);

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
