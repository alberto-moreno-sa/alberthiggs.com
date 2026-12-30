import { useEffect, useState } from "react";
import { useLoadState } from "@alberthiggs/ciudad-viewer";

/** What to say over the viewer while there is no city in it; nothing on the server, which cannot know. */
export const useViewerNote = (live: boolean): string | null => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { ready } = useLoadState();
  if (!mounted) return null;
  if (!live) return "Live viewer off — it needs WebGL and motion";
  return ready ? null : "Streaming the city…";
};
