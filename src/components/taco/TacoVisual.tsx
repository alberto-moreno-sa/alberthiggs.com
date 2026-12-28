import { cn } from "~/lib/cn";
import {
  FULL_VIEW,
  TACO_COMPLETE_AT,
  fadeRise,
  type LayerStyle,
} from "./layers";

/**
 * The taco, drawn layer by layer as `progress` runs 0→1. Decorative: the
 * ingredient copy beside it carries the meaning. Pass `className` to size it
 * for the page it sits in; the default is the plain one. `viewBox` crops the
 * canvas and `layerStyle` replaces the reveal; both default to the plain ones, so
 * the paths and colours are the same everywhere the taco appears.
 */
export const TacoVisual = ({
  progress,
  className,
  viewBox = FULL_VIEW,
  layerStyle = fadeRise,
}: {
  progress: number;
  className?: string;
  viewBox?: string;
  layerStyle?: LayerStyle;
}) => (
  <svg
    viewBox={viewBox}
    className={cn(
      "w-full max-w-[280px] md:max-w-[320px]",
      progress >= TACO_COMPLETE_AT && "taco-complete",
      className,
    )}
    aria-hidden="true"
  >
    {/* Tortilla — curved shell */}
    <g style={layerStyle(progress, 0.0)}>
      <path
        d="M40 200 Q40 310 150 320 Q260 310 260 200"
        fill="none"
        stroke="#d4a574"
        strokeWidth="28"
        strokeLinecap="round"
      />
      {/* Inner tortilla texture lines */}
      <path
        d="M65 220 Q65 290 150 298 Q235 290 235 220"
        fill="none"
        stroke="#c4956a"
        strokeWidth="2"
        strokeDasharray="4 8"
        opacity="0.4"
      />
    </g>

    {/* Carne Asada — meat chunks */}
    <g style={layerStyle(progress, 0.2)}>
      <rect x="80" y="230" width="30" height="18" rx="5" fill="#8B4513" />
      <rect x="118" y="240" width="25" height="15" rx="4" fill="#7a3b10" />
      <rect x="150" y="228" width="35" height="20" rx="6" fill="#8B4513" />
      <rect x="192" y="238" width="28" height="16" rx="5" fill="#7a3b10" />
      <rect x="100" y="252" width="22" height="14" rx="4" fill="#6d3310" />
      <rect x="160" y="255" width="26" height="13" rx="4" fill="#8B4513" />
    </g>

    {/* Cilantro y Cebolla — herbs and onion */}
    <g style={layerStyle(progress, 0.4)}>
      {/* Cilantro leaves */}
      <circle cx="95" cy="218" r="5" fill="#4aba6a" opacity="0.9" />
      <circle cx="130" cy="212" r="4" fill="#3da85e" opacity="0.8" />
      <circle cx="165" cy="216" r="5.5" fill="#4aba6a" opacity="0.9" />
      <circle cx="200" cy="220" r="4" fill="#3da85e" opacity="0.8" />
      <circle cx="148" cy="222" r="3.5" fill="#4aba6a" opacity="0.7" />
      {/* Onion pieces */}
      <ellipse cx="110" cy="225" rx="8" ry="3" fill="#e8e0d0" opacity="0.7" />
      <ellipse cx="175" cy="222" rx="7" ry="3" fill="#e8e0d0" opacity="0.6" />
      <ellipse cx="140" cy="230" rx="6" ry="2.5" fill="#e8e0d0" opacity="0.5" />
    </g>

    {/* Salsa Roja — red drizzle */}
    <g style={layerStyle(progress, 0.6)}>
      <path
        d="M85 208 Q105 200 125 210 Q145 218 165 207 Q185 196 205 208"
        fill="none"
        stroke="#cc3333"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M95 215 Q120 208 140 216 Q160 224 185 213"
        fill="none"
        stroke="#b82828"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.6"
      />
      {/* Salsa drops */}
      <circle cx="100" cy="213" r="2.5" fill="#cc3333" opacity="0.7" />
      <circle cx="170" cy="210" r="2" fill="#cc3333" opacity="0.6" />
    </g>

    {/* Limón — lime wedge + juice */}
    <g style={layerStyle(progress, 0.8)}>
      {/* Lime wedge */}
      <path
        d="M210 160 Q230 150 240 165 Q235 180 215 175 Z"
        fill="#bef264"
        opacity="0.9"
      />
      <path
        d="M218 162 L228 168"
        stroke="#a3d94e"
        strokeWidth="1.5"
        opacity="0.6"
      />
      <path
        d="M220 167 L230 160"
        stroke="#a3d94e"
        strokeWidth="1.5"
        opacity="0.6"
      />
      {/* Juice drops */}
      <circle cx="190" cy="185" r="2" fill="#bef264" opacity="0.5" />
      <circle cx="175" cy="178" r="1.5" fill="#bef264" opacity="0.4" />
      <circle cx="200" cy="192" r="1.5" fill="#bef264" opacity="0.3" />
    </g>
  </svg>
);
