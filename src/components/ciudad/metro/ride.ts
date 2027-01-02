/** px from the top of the viewport */
export interface Span {
  top: number;
  height: number;
}

interface Ride {
  /** -1 before the first stop */
  stop: number;
  /** 0–1 */
  progress: number;
}

export const ARRIVAL = 0.4;

/** The stops are evenly spaced, whatever the height of their sections. */
export const rideAt = (sections: readonly Span[], line: number): Ride => {
  const stop = sections.filter((s) => s.top <= line).length - 1;
  if (stop < 0) return { stop, progress: 0 };

  const last = sections.length - 1;
  if (stop === last) return { stop, progress: 1 };

  const { top, height } = sections[stop];
  const through = Math.min(1, (line - top) / height);
  return { stop, progress: (stop + through) / last };
};
