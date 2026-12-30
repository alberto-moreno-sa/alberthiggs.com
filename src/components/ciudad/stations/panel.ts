/**
 * The centred page: everything on it lives inside this. Capped at
 * `--ciudad-container` (100rem) so on a 2000 px screen the copy starts about
 * 260 px in rather than hugging the left edge; up to 1600 px it is the
 * viewport, and the gutter alone sets the margin, as it always did.
 */
export const CONTAINER =
  "mx-auto w-full max-w-(--ciudad-container) px-6 sm:px-10 lg:px-16";

/**
 * The panel every station card sits on.
 *
 * 92 % of the stage colour: 1 px wireframe edges vanish behind it, while the
 * city still tints it faintly. No backdrop blur: it did not hide those lines
 * and it costs compositing over a canvas that redraws every frame.
 */
export const PANEL =
  "rounded-lg border border-white/10 bg-[#05070a]/92 p-5 sm:p-6 2xl:p-8";

/**
 * Below lg the city runs behind the whole content column, so every block of
 * bare text (hero copy, station headers, the credit) sits on a full-bleed band
 * of the same colour. From lg up the stage veil covers the column instead
 * (`.ciudad-veil` in styles.css).
 */
export const BAND =
  "max-lg:-mx-6 max-lg:bg-[#05070a]/88 max-lg:px-6 sm:max-lg:-mx-10 sm:max-lg:px-10";

/**
 * Below lg, a block of text that stands above a panel — a station's header,
 * the taco's copy — sits on a plate cut like the panel itself: same inset,
 * border, corners and tint, so the two stack as one card over the city. A
 * full-bleed band there read as a loose slab, with a strip of city between
 * it and the rounded card. Capped at the column like the card, so on a
 * tablet the two share a right edge. From lg up the veil does the work and
 * the plate is nothing.
 */
export const PLATE =
  "max-lg:max-w-(--ciudad-column) max-lg:rounded-lg max-lg:border max-lg:border-white/10 max-lg:bg-[#05070a]/92 max-lg:px-5 sm:max-lg:px-6";

/**
 * The corridor readout floats over the city itself, and its small print was
 * lost whenever a building or the traffic passed behind it. The same colour as
 * the panels, with a soft edge: a shadow rather than padding, so the readout
 * keeps its place and width, and over the empty sky nothing shows.
 */
export const HUD_PLATE =
  "bg-[#05070a]/80 shadow-[0_0_12px_12px_rgb(5_7_10/0.8)]";

/** The bright corners of a frame over the city. */
export const CORNERS = [
  "-left-px -top-px border-l border-t",
  "-right-px -top-px border-r border-t",
  "-bottom-px -left-px border-b border-l",
  "-bottom-px -right-px border-b border-r",
];

/*
 * Type scale. The column is 40rem, 44rem from xl and 50rem from 2xl
 * (`--ciudad-column` in styles.css); the text grows with it so a wide screen
 * does not read as small print in a big box.
 */

/** Panel headings: "About Me", "Skills", "Testimonials". 18 → 20 → 24 px. */
export const HEADING =
  "font-mono text-lg font-semibold text-text-primary lg:text-xl 2xl:text-2xl";

/** Running copy inside a panel: 16 → 17 → 18 px. */
export const BODY =
  "text-base leading-relaxed text-text-secondary lg:text-[17px] 2xl:text-lg";

/** Descriptions, bullets, quotes: 14 → 16 px from lg. */
export const ITEM = "text-sm leading-relaxed text-text-secondary lg:text-base";

/** Metadata — metrics, counts, small print: 12 → 13 → 14 px. */
export const META = "text-xs lg:text-[13px] 2xl:text-sm";

/** Added to a Pill so the chips grow with the metadata. */
export const CHIP = "lg:text-[13px] 2xl:text-sm";

export const SUBHEAD =
  "mb-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-text-muted lg:text-[11px] 2xl:text-xs";

export const EXTERNAL = {
  target: "_blank",
  rel: "noopener noreferrer",
} as const;
