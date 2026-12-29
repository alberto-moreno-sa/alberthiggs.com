/**
 * Which card the frame beside them is about: the last one whose top is at or
 * above `line` (the frame's middle), so in the gap between two it is still
 * the one above. The first, before the line reaches any.
 */
export const activeCard = (tops: readonly number[], line: number): number =>
  Math.max(0, tops.filter((top) => top <= line).length - 1);
