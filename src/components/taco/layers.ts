/**
 * taco/layers.ts — The five layers of the taco and the maths that reveals them.
 *
 * The taco station (ciudad/stations/StationTaco) and its scan read these, so
 * the ingredients, their copy and their thresholds live in exactly one place.
 */
import type { CSSProperties } from "react";

export interface TacoLayer {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  /** scroll progress (0–1) at which the layer starts to appear */
  threshold: number;
}

export const TACO_LAYERS: readonly TacoLayer[] = [
  {
    id: "tortilla",
    name: "Tortilla",
    subtitle: "The Base",
    description:
      "Every great taco starts with a solid foundation — just like every great product starts with clean architecture and reliable fundamentals.",
    threshold: 0.0,
  },
  {
    id: "carne",
    name: "Carne Asada",
    subtitle: "The Substance",
    description:
      "The core that brings everything together. Years of frontend engineering, building real products that serve millions of users.",
    threshold: 0.2,
  },
  {
    id: "cilantro",
    name: "Cilantro & Onion",
    subtitle: "The Freshness",
    description:
      "Fresh perspectives and attention to detail. Design systems, component libraries, and the small touches that elevate the experience.",
    threshold: 0.4,
  },
  {
    id: "salsa",
    name: "Salsa Roja",
    subtitle: "The Flavor",
    description:
      "The bold flavor — passion for performance, accessibility, and pushing the boundaries of what's possible on the web.",
    threshold: 0.6,
  },
  {
    id: "limon",
    name: "Lime",
    subtitle: "The Finishing Touch",
    description:
      "The finishing squeeze that ties it all together. Continuous improvement, mentoring, and the drive to make every release better than the last.",
    threshold: 0.8,
  },
];

/** Progress past which the taco counts as built and starts to glow. */
export const TACO_COMPLETE_AT = 0.95;

/** Each layer fades and settles over this much scroll past its threshold. */
const REVEAL_SPAN = 0.15;

/** 0 before the layer's threshold, 1 once it has fully arrived. */
const reveal = (progress: number, threshold: number): number =>
  progress < threshold ? 0 : Math.min(1, (progress - threshold) / REVEAL_SPAN);

export const layerOpacity = (progress: number, threshold: number): number =>
  reveal(progress, threshold);

/** Pixels the layer still has to rise: 20 at first, 0 once settled. */
export const layerTranslateY = (progress: number, threshold: number): number =>
  20 * (1 - reveal(progress, threshold));

/** Inline style of one layer's group for a progress and its threshold. */
export type LayerStyle = (progress: number, threshold: number) => CSSProperties;

/** The plain reveal: each layer fades in as it rises its last 20 px. */
export const fadeRise: LayerStyle = (progress, threshold) => ({
  opacity: layerOpacity(progress, threshold),
  transform: `translateY(${layerTranslateY(progress, threshold)}px)`,
});

/** The canvas TacoVisual was drawn on. */
export const FULL_VIEW = "0 0 300 360";
/** Just the drawing, shell to lime, for a frame that centres on the taco. */
export const DRAWING_VIEW = "15 125 270 220";

/** Index of the last layer whose threshold the progress has reached. */
export const activeLayerIndex = (progress: number): number =>
  TACO_LAYERS.reduce(
    (acc, layer, i) => (progress >= layer.threshold ? i : acc),
    0,
  );
