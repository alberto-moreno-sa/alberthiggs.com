/** The viewer's own controls, on a 24 px grid, in the same line as the metro's pictograms. */
const GLYPHS = {
  play: "M7 4.5v15l12-7.5z",
  pause: "M8.5 5v14M15.5 5v14",
  forward: "M12 19.5v-15M5.5 11 12 4.5l6.5 6.5",
  back: "M12 4.5v15M5.5 13l6.5 6.5 6.5-6.5",
  slideLeft: "M19.5 12h-15M11 5.5 4.5 12l6.5 6.5",
  slideRight: "M4.5 12h15M13 5.5l6.5 6.5-6.5 6.5",
  left: "M9 13.5 4 8.5l5-5M4 8.5h9.5a6 6 0 0 1 6 6v6",
  right: "M15 13.5l5-5-5-5M20 8.5h-9.5a6 6 0 0 0-6 6v6",
  up: "M6 12l6-6 6 6M6 19l6-6 6 6",
  down: "M6 5l6 6 6-6M6 12l6 6 6-6",
  in: "M12 5v14M5 12h14",
  out: "M5 12h14",
  pad: "M12 3v18M3 12h18M9.5 5.5 12 3l2.5 2.5M9.5 18.5 12 21l2.5-2.5M5.5 9.5 3 12l2.5 2.5M18.5 9.5 21 12l-2.5 2.5",
  grow: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  shrink: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5",
} as const;

export type GlyphName = keyof typeof GLYPHS;

export const Glyph = ({ name }: { name: GlyphName }) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="h-5 w-5 fill-none stroke-current stroke-[1.6]"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={GLYPHS[name]} />
  </svg>
);
