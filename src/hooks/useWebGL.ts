import { useEffect, useState } from "react";

/** Renderer strings of the software rasterisers browsers fall back to. */
const SOFTWARE_GL = /swiftshader|llvmpipe|softpipe|software/i;

/**
 * Whether this browser can draw the city: a hardware WebGL 2 context and
 * DecompressionStream, which the tiles are gunzipped with.
 *
 * WebGL 2 specifically: three.js dropped WebGL 1 in r163, so a browser that
 * only offers the old context would pass a looser probe and then throw inside
 * the renderer. A software-rendered context (SwiftShader, llvmpipe) counts
 * as none: it would draw twelve thousand buildings at a frame a second, and
 * the still picture serves that visitor better. `null` until the effect has
 * run — the server cannot know, and the first client render has to agree
 * with it. Callers treat `null` as "not yet".
 */
export const useWebGL = (): boolean | null => {
  const [supported, setSupported] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      if (typeof DecompressionStream === "undefined") {
        setSupported(false);
        return;
      }
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2");
      let ok = gl !== null;
      if (gl) {
        const info = gl.getExtension("WEBGL_debug_renderer_info");
        const renderer = info
          ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
          : "";
        if (SOFTWARE_GL.test(renderer)) ok = false;
      }
      setSupported(ok);
      // Browsers cap live contexts (around 16) and force-lose the oldest past
      // that, so a probe left for the GC is one slot taken from the real one.
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      setSupported(false);
    }
  }, []);

  return supported;
};
