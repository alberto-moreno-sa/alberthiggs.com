import { Suspense, lazy, useEffect, useState } from "react";
import {
  LandmarkLabels,
  StaticCity,
  ciudadStore,
} from "@alberthiggs/ciudad-viewer";
import { SectionHeader } from "~/components/ui/SectionHeader";
import { StageBoundary } from "~/components/ciudad/StageBoundary";
import { useStageMode } from "~/components/ciudad/useStageMode";
import { STATIONS } from "~/components/ciudad/copy";
import {
  ReformaFrame,
  type FrameLabels,
} from "~/components/ciudad/stations/ReformaFrame";

// three.js only ever reaches the browser, and only once asked for.
const CityCanvas = lazy(() => import("@alberthiggs/ciudad-viewer/canvas"));

/** The frame is the one /lab/ciudad gives its Proyectos station, worded in English here. */
const STATION = STATIONS.find((s) => s.id === "proyectos") ?? STATIONS[0];
const LABELS: FrameLabels = {
  lang: "en",
  title: "Reforma · CDMX",
  help: "Drag to turn",
  helpMore: " · arrows to move · pinch to zoom",
  still: "Still picture",
};

/**
 * Reforma, in wireframe: the city the lab page flies over (/lab/ciudad), in
 * a frame on the home. The same frame, controls, figures and link as the
 * page's Proyectos station (ReformaFrame), with the canvas drawn inside it.
 *
 * The canvas pulls in three.js and starts streaming tiles as soon as it
 * mounts, so it stays behind a click: until then the frame shows the still
 * the package ships, which also renders on the server. Where the stage
 * cannot be live (no hardware WebGL 2, reduced motion) the still stays and
 * says so.
 */
const Reforma = () => {
  const { live, still } = useStageMode();
  const [launched, setLaunched] = useState(false);
  const on = live && launched;

  // Leaving the home forgets the camera, so the lab pages start clean.
  useEffect(() => () => ciudadStore.resetAll(), []);

  const stage = on ? (
    <>
      <StageBoundary>
        <Suspense fallback={null}>
          <CityCanvas />
        </Suspense>
      </StageBoundary>
      <LandmarkLabels />
    </>
  ) : (
    <>
      <StaticCity />
      {live ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#05070a]/40">
          <button
            type="button"
            onClick={() => setLaunched(true)}
            className="rounded border border-accent/40 bg-[#05070a]/80 px-5 py-2.5 font-mono text-sm text-accent transition hover:border-accent hover:bg-accent/10"
          >
            Launch viewer
          </button>
          <span className="font-mono text-xs text-text-muted">
            streams ~50 KB tiles on demand
          </span>
        </div>
      ) : still ? (
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center font-mono text-xs uppercase tracking-[0.14em] text-text-muted">
          <span className="rounded bg-[#05070a]/85 px-3 py-2">
            Live viewer off — it needs WebGL and motion
          </span>
        </p>
      ) : null}
    </>
  );

  return (
    <section id="reforma" className="relative py-24">
      <div className="relative mx-auto max-w-6xl px-6">
        <SectionHeader
          label="lidar"
          title="Reforma in wireframe"
          className="mb-4"
        >
          <p className="mt-4 max-w-2xl text-text-secondary">
            Building footprints are widely available; their heights are not —
            only 7% of the buildings along Reforma carry one. So I measured
            them: every footprint is rasterised against INEGI&apos;s 1.5 m LiDAR
            surface and terrain models, giving a height for 99.5% of them. The
            towers come out within a few metres of their published figures. The
            viewer draws the corridor as wire, streams it in 50 KB tiles and
            flies it down the avenue from the Ángel to Chapultepec, with the
            traffic simulated on the real streets.
          </p>
        </SectionHeader>

        <ReformaFrame
          station={STATION}
          live={on}
          stage={stage}
          labels={LABELS}
        />

        {/* The INEGI credit stays in Spanish because that is the wording their
            terms of use prescribe, and the product name is a proper noun. */}
        <p className="mt-6 font-mono text-[11px] leading-relaxed text-text-muted">
          Elevation data —{" "}
          <span lang="es">
            Fuente: INEGI, Modelos Digitales de Elevación de alta resolución
            LiDAR 1.5 m
          </span>
          , sheets E14A39 B1–B4, 2020 edition. Building footprints © Overture
          Maps Foundation / © OpenStreetMap contributors (ODbL). Streets ©
          OpenStreetMap contributors (ODbL).
        </p>
      </div>
    </section>
  );
};

export default Reforma;
