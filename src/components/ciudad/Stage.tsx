/**
 * ciudad/Stage.tsx — The fixed layer behind the page: the city, live or still.
 *
 * Shared by the page (CiudadHero) and the full-screen viewer (CiudadVisor):
 * both decide the same way whether the stage can be live (useStageMode.ts),
 * and both put the same things behind their content — the canvas or its still,
 * the legibility veil the viewer frame opens (useVeilHole), the solid veil
 * around that frame, and the landmark labels the canvas places.
 */
import { Component, Suspense, lazy, type ReactNode } from "react";
import { cn } from "~/lib/cn";
import {
  LandmarkLabels,
  StaticCity,
  VEIL_ID,
  VEIL_SOLID_ID,
  ciudadStore,
} from "@alberthiggs/ciudad-viewer";

// three.js only ever reaches the browser, and only when it will be drawn.
const CityCanvas = lazy(() => import("@alberthiggs/ciudad-viewer/canvas"));

/**
 * Keeps a broken stage from taking the page with it.
 *
 * Suspense does not catch errors. Without this, a canvas chunk that 404s after
 * a deploy, or a renderer that throws on a GPU the probe misjudged, would
 * unwind to the root errorComponent and replace the server-rendered copy with
 * a 500 screen. Here it logs, marks the stage as lost, and the card stays.
 */
class StageBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[ciudad] stage failed, staying on the card:", error);
    ciudadStore.setLoad({ lost: true });
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export const Stage = ({ live, still }: { live: boolean; still: boolean }) => (
  <div
    className={cn("fixed inset-0 z-0", !live && "dot-grid")}
    role={live || still ? "img" : undefined}
    aria-label={
      live
        ? "Wireframe flyover of the Paseo de la Reforma corridor in Mexico City: 12,414 buildings drawn at heights measured from public LiDAR. Decorative; the page text carries the content."
        : still
          ? "Still picture of the wireframe city of the Paseo de la Reforma corridor; the live flyover needs WebGL 2 and motion. Decorative; the page text carries the content."
          : undefined
    }
  >
    {live ? (
      <StageBoundary>
        <Suspense fallback={null}>
          <CityCanvas />
        </Suspense>
      </StageBoundary>
    ) : still ? (
      <StaticCity />
    ) : null}
    {/* Legibility. From lg up: opaque from the left edge to where the
        text column ends — container margin, gutter and column, all read
        from the same CSS variables the layout uses — then fading to clear
        over 10rem, so the city stays whole beyond the text at any width.
        Below lg the copy and the city share the width: a light scrim calms
        the wire, and every block of text brings its own band (BAND in
        stations/panel.ts). The gradient lives in styles.css. */}
    <div
      id={VEIL_ID}
      aria-hidden="true"
      className="ciudad-veil pointer-events-none absolute inset-0"
    />
    {/* The viewer frame in Proyectos fades this in around itself (useVeilHole). */}
    <div
      id={VEIL_SOLID_ID}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[#05070a] opacity-0"
    />
    <LandmarkLabels />
  </div>
);
