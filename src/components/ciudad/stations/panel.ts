/**
 * The panel every station card sits on.
 *
 * 92 % of the stage colour: 1 px wireframe edges vanish behind it, while the
 * city still tints it faintly. No backdrop blur: it did not hide those lines
 * and it costs compositing over a canvas that redraws every frame.
 */
export const PANEL =
  "rounded-lg border border-white/10 bg-[#05070a]/92 p-5 sm:p-6";

/**
 * Below lg the city runs behind the whole content column, so every block of
 * bare text (hero copy, station headers, the credit) sits on a full-bleed band
 * of the same colour. From lg up the stage gradient covers the column instead.
 */
export const BAND =
  "max-lg:-mx-6 max-lg:bg-[#05070a]/88 max-lg:px-6 sm:max-lg:-mx-10 sm:max-lg:px-10";

export const SUBHEAD =
  "mb-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-text-muted";

export const EXTERNAL = {
  target: "_blank",
  rel: "noopener noreferrer",
} as const;
