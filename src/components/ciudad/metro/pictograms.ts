import { TACO_STATION_ID, VIEWER_STATION_ID } from "../copy";

/** A circle as path data, so each pictogram is a single path. */
const ring = (cx: number, cy: number, r: number): string =>
  `M${cx + r} ${cy}a${r} ${r} 0 1 1 ${-2 * r} 0 ${r} ${r} 0 0 1 ${2 * r} 0Z`;

/** A dot the width of the stroke. */
const dot = (x: number, y: number): string => `M${x} ${y}v.01`;

/**
 * One pictogram per stop, the way Mexico City's metro gives every station
 * its own. Drawn for this page, on a 24 px grid, in 1.6 px line; none is the
 * metro's artwork.
 */
export const PICTOGRAMS: Readonly<Record<string, string>> = {
  // A person
  "sobre-mi": `${ring(12, 8, 4)}M4.5 20.5c.6-4.2 3.6-6 7.5-6s6.9 1.8 7.5 6`,
  // A clock
  ahora: `${ring(12, 12, 8.5)}M12 7v5l3.5 2.2`,
  // Four stops, joined
  trayectoria: `M5.6 17.4 9 11.8m2.8-.6 2.7 2m2.3-1.8 1.9-4.5${ring(4.8, 19, 1.9)}${ring(10, 10, 1.9)}${ring(16, 14.2, 1.9)}${ring(19.4, 5, 1.9)}`,
  // A box
  proyectos: "M12 3 20 7.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  // Three buildings on the avenue
  [VIEWER_STATION_ID]: `M4 21V9h6v12M10 21V3h5v18M15 21V12h5v9M2.5 21h19${dot(12.5, 7)}${dot(12.5, 11)}`,
  // A taco: the near half of the tortilla, the far one, the filling
  [TACO_STATION_ID]: `M2 18.5C2 11.5 6 8 11 8s9 3.5 9 10.5zM5.5 10.2C6 6.5 10 4.5 14 5.2c5 .8 8 5 8 11.3l-2 2${dot(7, 14.5)}${dot(11, 12.5)}${dot(15, 14.5)}`,
  // A quote
  testimonios: "M4 4.5h16V16h-8.5L7 20v-4H4zM8.5 9v2.5M12 9v2.5M15.5 9v2.5",
  // An envelope
  contacto: "M3.5 5.5h17v13h-17zM4 6.5l8 6.5 8-6.5",
};
