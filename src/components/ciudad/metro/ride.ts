/**
 * metro/ride.ts — Where the train of the menu is, from where the page is.
 *
 * The maths alone, with no DOM: useMetroRide measures the sections and hands
 * them over.
 */

/** A section on screen: its top, in px from the top of the viewport. */
export interface Span {
  top: number;
  height: number;
}

export interface Ride {
  /** The stop whose section the page is in; -1 before the first. */
  stop: number;
  /** 0–1 along the line, from the first stop to the last. */
  progress: number;
}

/** How far down the screen, 0–1, a section counts as reached. */
export const ARRIVAL = 0.4;

/**
 * The stops are evenly spaced and the sections are not (from one screen to
 * more than three), so the train covers each stretch at the pace of its own
 * section: at a stop when the section arrives, at the next when it is over.
 * The last section has no stretch after it.
 */
export const rideAt = (sections: readonly Span[], line: number): Ride => {
  const stop = sections.filter((s) => s.top <= line).length - 1;
  if (stop < 0) return { stop, progress: 0 };

  const last = sections.length - 1;
  if (stop === last) return { stop, progress: 1 };

  const { top, height } = sections[stop];
  const through = Math.min(1, (line - top) / height);
  return { stop, progress: (stop + through) / last };
};
