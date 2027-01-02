import type { CSSProperties } from "react";

export interface TacoLayer {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  /** Scroll progress (0–1) at which it starts to appear. */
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

export const TACO_COMPLETE_AT = 0.95;

const REVEAL_SPAN = 0.15;

const reveal = (progress: number, threshold: number): number =>
  progress < threshold ? 0 : Math.min(1, (progress - threshold) / REVEAL_SPAN);

export const layerOpacity = (progress: number, threshold: number): number =>
  reveal(progress, threshold);

/** px */
export const layerTranslateY = (progress: number, threshold: number): number =>
  20 * (1 - reveal(progress, threshold));

export type LayerStyle = (progress: number, threshold: number) => CSSProperties;

export const fadeRise: LayerStyle = (progress, threshold) => ({
  opacity: layerOpacity(progress, threshold),
  transform: `translateY(${layerTranslateY(progress, threshold)}px)`,
});

export const FULL_VIEW = "0 0 300 360";
export const DRAWING_VIEW = "15 125 270 220";

export const activeLayerIndex = (progress: number): number =>
  TACO_LAYERS.reduce(
    (acc, layer, i) => (progress >= layer.threshold ? i : acc),
    0,
  );
