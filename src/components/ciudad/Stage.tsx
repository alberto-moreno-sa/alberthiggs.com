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
    <div
      id={VEIL_ID}
      aria-hidden="true"
      className="ciudad-veil pointer-events-none absolute inset-0"
    >
      {/* The camera frames the city to the right of this element. */}
      <div id={VEIL_COLUMN_ID} className="h-0 w-0 lg:w-(--ciudad-veil-edge)" />
    </div>
    <div
      id={VEIL_SOLID_ID}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[#05070a] opacity-0"
    />
    <LandmarkLabels />
  </div>
);
