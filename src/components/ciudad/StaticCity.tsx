/**
 * ciudad/StaticCity.tsx — The city as a picture, for a browser that cannot
 * draw it.
 *
 * A capture of the live stage at station 00, the hero's own view with the
 * traffic in place, shown where WebGL 2 is missing or software-rendered,
 * where DecompressionStream is missing, where the context was lost, or where
 * motion is reduced. Two captures, one per orientation, because the stage
 * frames the city differently on a phone (no view widening, the corridor
 * up the middle): a landscape WebP in three widths and a portrait one in
 * two. Decorative: the copy carries the content, and the stage names the
 * picture.
 *
 * To regenerate after a change to the look: load /lab/ciudad at 2400×1350
 * and at 1080×1920, wait for the tiles and the traffic, hide everything but
 * the canvas (the veil included, it is applied again on top of this
 * picture) and capture the canvas; encode with cwebp at 2400, 1600 and
 * 1000 px wide, and at 1080 and 720.
 */
const LANDSCAPE = [1000, 1600, 2400] as const;
const PORTRAIT = [720, 1080] as const;
const src = (w: number) => `/data/city/still-${w}.webp`;
const portraitSrc = (w: number) => `/data/city/still-portrait-${w}.webp`;
const set = (widths: readonly number[], url: (w: number) => string) =>
  widths.map((w) => `${url(w)} ${w}w`).join(", ");

export const StaticCity = () => (
  <picture>
    <source
      media="(orientation: portrait)"
      srcSet={set(PORTRAIT, portraitSrc)}
      sizes="100vw"
    />
    <img
      src={src(1600)}
      srcSet={set(LANDSCAPE, src)}
      sizes="100vw"
      alt=""
      decoding="async"
      className="absolute inset-0 h-full w-full object-cover object-[72%_50%]"
    />
  </picture>
);
