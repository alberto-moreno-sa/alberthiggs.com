/**
 * ciudad/Stage.tsx — The fixed layer behind the page: the city, live or still.
 *
 * Shared by the page (CiudadHero) and the full-screen viewer (CiudadVisor):
 * both decide the same way whether the stage can be live (useStageMode.ts),
 * and both put the same things behind their content — the canvas or its still,
 * the legibility veil the viewer frame opens (useVeilHole), the solid veil
 * around that frame, and the landmark labels the canvas places.
 */
import { Suspense, lazy } from "react";
import { cn } from "~/lib/cn";
import { StageBoundary } from "./StageBoundary";
import {
  LandmarkLabels,
  StaticCity,
  VEIL_COLUMN_ID,
  VEIL_ID,
  VEIL_SOLID_ID,
} from "@alberthiggs/ciudad-viewer";

// three.js only ever reaches the browser, and only when it will be drawn.
const CityCanvas = lazy(() => import("@alberthiggs/ciudad-viewer/canvas"));

export const Stage = ({ live, still }: { live: boolean; still: boolean }) => (
  <div
    className={cn("fixed inset-0 z-0 legacy-hidden", !live && "dot-grid")}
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
    >
      {/* As wide as the veil is opaque: the camera looks beside it. */}
      <div id={VEIL_COLUMN_ID} className="h-0 w-0 lg:w-(--ciudad-veil-edge)" />
    </div>
    {/* The viewer frame in station 05 fades this in around itself (useVeilHole). */}
    <div
      id={VEIL_SOLID_ID}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[#05070a] opacity-0"
    />
    <LandmarkLabels />
  </div>
);
