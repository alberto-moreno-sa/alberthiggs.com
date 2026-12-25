import {
  Component,
  Suspense,
  lazy,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Link, getRouteApi } from "@tanstack/react-router";
import { usePrefersReducedMotion } from "~/hooks/usePrefersReducedMotion";
import { useWebGL } from "~/hooks/useWebGL";
import { cn } from "~/lib/cn";
import { ciudadStore, useLoadState } from "./ciudadStore";
import { CoordinatesCard } from "./CoordinatesCard";
import { STATIONS } from "./copy";
import { Hud } from "./Hud";
import {
  currentRole,
  heroStats,
  orderProjects,
  pastRoles,
} from "./stationContent";
import { StationSection } from "./StationSection";
import { StationAhora } from "./stations/StationAhora";
import { StationContacto } from "./stations/StationContacto";
import { StationProyectos } from "./stations/StationProyectos";
import { StationTrayectoria } from "./stations/StationTrayectoria";
import { BAND } from "./stations/panel";
import { useScrollDrive } from "./useScrollDrive";

const route = getRouteApi("/lab/ciudad");

// three.js only ever reaches the browser, and only when it will be drawn.
const CityCanvas = lazy(() => import("./CityCanvas"));

const useMounted = (): boolean => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
};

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

/**
 * "La ciudad medida" — the hero prototype.
 *
 * Layered: a fixed stage behind everything (the canvas, or nothing), a fixed
 * legibility gradient on the left, the HUD, then the scrolling copy on top.
 * The copy and the coordinates card are server-rendered; the canvas mounts on
 * the client only when motion is allowed and WebGL exists, and the card fades
 * out once the first tile has painted.
 *
 * Every word about Alberto comes from the route loader: the same CMS data the
 * home renders, dealt out to the four stations by `stationContent`.
 */
export const CiudadHero = () => {
  const data = route.useLoaderData();
  const { personal } = data;
  const [firstName, ...rest] = personal.name.split(" ");
  const lastName = rest.join(" ");
  const stats = heroStats(personal);
  const role = currentRole(data.experience);
  const projects = orderProjects(data.projects);

  const mounted = useMounted();
  const reducedMotion = usePrefersReducedMotion();
  const webgl = useWebGL();
  const load = useLoadState();
  useScrollDrive();

  const live = mounted && !reducedMotion && webgl === true && !load.lost;
  const showCard = !live || !load.ready;

  // Once faded, the card goes `visibility: hidden` rather than unmounting: it
  // leaves the accessibility tree either way, but keeps its box, so the copy
  // stacked above it on narrow screens does not jump when the city paints.
  const [cardHidden, setCardHidden] = useState(false);
  useEffect(() => {
    if (showCard) {
      setCardHidden(false);
      return;
    }
    const t = setTimeout(() => setCardHidden(true), 800);
    return () => clearTimeout(t);
  }, [showCard]);

  // Leaving the route forgets everything, including a lost-stage verdict, so
  // the next visit gets a fresh attempt.
  useEffect(() => () => ciudadStore.resetAll(), []);

  return (
    <div className="relative min-h-screen bg-[#05070a] text-text-primary">
      {/* Stage */}
      <div
        className={cn("fixed inset-0 z-0", !live && "dot-grid")}
        role={live ? "img" : undefined}
        aria-label={
          live
            ? "Wireframe flyover of the Paseo de la Reforma corridor in Mexico City: 12,414 buildings drawn at heights measured from public LiDAR. Decorative; the page text carries the content."
            : undefined
        }
      >
        {live ? (
          <StageBoundary>
            <Suspense fallback={null}>
              <CityCanvas />
            </Suspense>
          </StageBoundary>
        ) : null}
        {/* Legibility. From lg up: opaque over the text column — the wider
            of 45 % and 36rem, which is the column's padding plus its max-w-xl
            copy, or the h1 at 1024 — then fading to clear by 68 % (47rem at
            1024), so the city stays whole on the right. Below lg the copy and
            the city share the width: a light scrim calms the wire, and every
            block of text brings its own band (BAND in stations/panel.ts). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#05070a]/50 lg:bg-[linear-gradient(90deg,#05070a_0,#05070a_max(45%,36rem),rgba(5,7,10,0)_max(68%,47rem))]"
        />
      </div>

      <Hud />

      <Link
        to="/"
        className="fixed left-4 top-4 z-20 rounded border border-white/10 bg-[#05070a]/85 px-3 py-1.5 font-mono text-xs text-white/70 transition hover:text-white sm:left-6 sm:top-6"
      >
        ← back
      </Link>

      <main id="main-content" className="relative z-10">
        <section
          aria-labelledby="hero-name"
          className="flex min-h-screen items-center px-6 pb-24 pt-28 sm:px-10 lg:px-16"
        >
          {/* Left-aligned, not centred: the copy then starts at the same
              64 px as the stations and ends inside the opaque part of the
              stage gradient. */}
          <div className="grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
            <div className={cn(BAND, "max-lg:py-8")}>
              <span className="section-label" lang="es">
                // la ciudad medida
              </span>
              <h1
                id="hero-name"
                className="mt-4 font-mono text-5xl font-bold leading-[0.9] tracking-tight sm:text-7xl lg:text-8xl"
              >
                {firstName}
                <br />
                <span className="text-accent">{lastName}</span>
              </h1>
              <p className="mt-6 font-mono text-sm tracking-wide text-accent/70 sm:text-base">
                {personal.title}
              </p>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-text-secondary md:text-xl">
                {personal.heroTagline}
              </p>

              <dl
                className="mt-10 grid max-w-md divide-x divide-border"
                style={{
                  gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))`,
                }}
              >
                {stats.map((s, i) => (
                  <div
                    key={s.label}
                    className={cn("pr-4 sm:pr-6", i > 0 && "pl-4 sm:pl-6")}
                  >
                    <dt className="mb-1 font-mono text-2xl font-bold text-accent sm:text-3xl">
                      {s.value}
                    </dt>
                    <dd className="text-balance font-mono text-[10px] uppercase tracking-wider text-text-muted sm:text-xs">
                      {s.label}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
                <a
                  href="#ahora"
                  lang="es"
                  className="group whitespace-nowrap rounded-lg border border-accent px-8 py-3.5 text-center font-mono text-sm text-accent transition-all duration-300 hover:bg-accent hover:text-bg"
                >
                  Recorrer la ciudad
                  <span className="ml-2 inline-block transition-transform duration-300 group-hover:translate-y-1">
                    ↓
                  </span>
                </a>
                <Link
                  to="/lab/survey"
                  className="whitespace-nowrap rounded-lg border border-border px-8 py-3.5 text-center font-mono text-sm text-text-secondary transition-all duration-300 hover:border-accent hover:text-accent"
                >
                  Open the full viewer →
                </Link>
              </div>
            </div>

            <div className="flex justify-center lg:justify-end">
              <CoordinatesCard
                name={personal.name}
                role={personal.title}
                className={cn(
                  showCard ? "opacity-100" : "opacity-0",
                  cardHidden && "invisible",
                )}
              />
            </div>
          </div>
        </section>

        <StationSection station={STATIONS[0]} total={STATIONS.length}>
          <StationAhora personal={personal} role={role} />
        </StationSection>
        <StationSection station={STATIONS[1]} total={STATIONS.length}>
          <StationTrayectoria
            roles={pastRoles(data.experience)}
            education={personal.education}
            skills={data.skills}
          />
        </StationSection>
        <StationSection station={STATIONS[2]} total={STATIONS.length}>
          <StationProyectos featured={projects.featured} more={projects.more} />
        </StationSection>
        <StationSection station={STATIONS[3]} total={STATIONS.length}>
          <StationContacto
            personal={personal}
            testimonials={data.testimonials}
          />
        </StationSection>

        <footer className="px-6 pb-10 pt-4 sm:px-10 lg:px-16">
          <p
            className={cn(
              BAND,
              "max-w-[40rem] font-mono text-[11px] leading-relaxed text-text-muted max-lg:py-4",
            )}
          >
            Elevation data —{" "}
            <span lang="es">
              Fuente: INEGI, Modelos Digitales de Elevación de alta resolución
              LiDAR 1.5 m
            </span>
            , sheets E14A39 B1–B4, 2020 edition. Building footprints © Overture
            Maps Foundation / © OpenStreetMap contributors (ODbL).
          </p>
        </footer>
      </main>
    </div>
  );
};
