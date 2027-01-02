/**
 * Apart from Stage.tsx: Fast Refresh needs modules that only export components.
 */
import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "~/hooks/usePrefersReducedMotion";
import { useLoadState, useWebGL } from "@alberthiggs/ciudad-viewer";

const useMounted = (): boolean => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
};

export const useStageMode = (): {
  mounted: boolean;
  live: boolean;
  still: boolean;
} => {
  const mounted = useMounted();
  const reducedMotion = usePrefersReducedMotion();
  const webgl = useWebGL();
  const load = useLoadState();
  const live = mounted && !reducedMotion && webgl === true && !load.lost;
  // `webgl` is null until probed.
  const still = mounted && webgl !== null && !live;
  return { mounted, live, still };
};
