export const CONTAINER =
  "mx-auto w-full max-w-(--ciudad-container) px-6 sm:px-10 lg:px-16";

/** No backdrop blur: expensive over a canvas that redraws every frame. */
export const PANEL =
  "rounded-lg border border-white/10 bg-[#05070a]/92 p-5 sm:p-6 2xl:p-8";

/**
 * Below lg the city runs behind the copy. From lg up `.ciudad-veil` covers it.
 */
export const BAND =
  "max-lg:-mx-6 max-lg:bg-[#05070a]/88 max-lg:px-6 sm:max-lg:-mx-10 sm:max-lg:px-10";

export const PLATE =
  "max-lg:max-w-(--ciudad-column) max-lg:rounded-lg max-lg:border max-lg:border-white/10 max-lg:bg-[#05070a]/92 max-lg:px-5 sm:max-lg:px-6";

export const HUD_PLATE =
  "bg-[#05070a]/80 shadow-[0_0_12px_12px_rgb(5_7_10/0.8)]";

export const CORNERS = [
  "-left-px -top-px border-l border-t",
  "-right-px -top-px border-r border-t",
  "-bottom-px -left-px border-b border-l",
  "-bottom-px -right-px border-b border-r",
];

export const HEADING =
  "font-mono text-lg font-semibold text-text-primary lg:text-xl 2xl:text-2xl";

export const BODY =
  "text-base leading-relaxed text-text-secondary lg:text-[17px] 2xl:text-lg";

export const ITEM = "text-sm leading-relaxed text-text-secondary lg:text-base";

export const META = "text-xs lg:text-[13px] 2xl:text-sm";

export const CHIP = "lg:text-[13px] 2xl:text-sm";

export const SUBHEAD =
  "mb-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-text-muted lg:text-[11px] 2xl:text-xs";

export const EXTERNAL = {
  target: "_blank",
  rel: "noopener noreferrer",
} as const;
