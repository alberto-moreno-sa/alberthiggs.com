/**
 * ciudad/useStageMode.ts — Whether the stage (Stage.tsx) can be live.
 *
 * Apart from the component so React Fast Refresh keeps working on it: a
 * module that exports both a component and hooks reloads the whole page.
 */
import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "~/hooks/usePrefersReducedMotion";
import { useLoadState, useWebGL } from "@alberthiggs/ciudad-viewer";

export const useMounted = (): boolean => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
};

/**
 * Whether the stage is live, still, or nothing yet, decided on the client:
 * live needs motion allowed, hardware WebGL 2 (useWebGL) and a stage that has
 * not failed; still is the fallback once the probe has answered. On the
 * server, and until mounted, both are false.
 */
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
  // The probe's verdict is in once `webgl` is not null; until then nothing
  // is drawn, as on the server.
  const still = mounted && webgl !== null && !live;
  return { mounted, live, still };
};
