import { useEffect, useState } from "react";

/**
 * Whether this browser can give us a WebGL 2 context.
 *
 * WebGL 2 specifically: three.js dropped WebGL 1 in r163, so a browser that
 * only offers the old context would pass a looser probe and then throw inside
 * the renderer. `null` until the effect has run — the server cannot know, and
 * the first client render has to agree with it. Callers treat `null` as "not
 * yet".
 */
export const useWebGL = (): boolean | null => {
  const [supported, setSupported] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2");
      setSupported(gl !== null);
      // Browsers cap live contexts (around 16) and force-lose the oldest past
      // that, so a probe left for the GC is one slot taken from the real one.
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      setSupported(false);
    }
  }, []);

  return supported;
};
