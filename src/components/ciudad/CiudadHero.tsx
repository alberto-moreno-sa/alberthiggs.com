import {
  Component,
  Suspense,
  lazy,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Link, getRouteApi } from "@tanstack/react-router";
import {
  Hud,
  LandmarkLabels,
  StaticCity,
  VEIL_ID,
  VEIL_SOLID_ID,
  ciudadStore,
  useLoadState,
  useScrollDrive,
  useWebGL,
} from "@alberthiggs/ciudad-viewer";
import { usePrefersReducedMotion } from "~/hooks/usePrefersReducedMotion";
import { cn } from "~/lib/cn";
import { CoordinatesCard } from "./CoordinatesCard";
import { HUD_LINES, STATIONS, TACO_STATION_ID } from "./copy";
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
import { StationSobreMi } from "./stations/StationSobreMi";
import { StationTaco } from "./stations/StationTaco";
import { StationTestimonios } from "./stations/StationTestimonios";
import { StationTrayectoria } from "./stations/StationTrayectoria";
import { BAND, CONTAINER } from "./stations/panel";

const route = getRouteApi("/lab/ciudad");

// three.js only ever reaches the browser, and only when it will be drawn.
const CityCanvas = lazy(() => import("@alberthiggs/ciudad-viewer/canvas"));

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
 * legibility veil over the text column, the HUD, then the scrolling copy on
 * top, centred in a 100rem container (CONTAINER in stations/panel.ts).
 * The copy and the coordinates card are server-rendered; the canvas mounts on
 * the client only when motion is allowed and WebGL exists, and the card fades
 * out once the first tile has painted. Where the canvas cannot mount, or the
 * stage is lost, a still of the same view takes its place (StaticCity) and
 * the card goes with it: the picture is the background then.
 *
 * Every word about Alberto comes from the route loader: the same CMS data the
 * home renders, dealt out to the stations by `stationContent`; the taco's
 * layers come from `components/taco`, shared with the home. Station 04,
 * Proyectos, holds the city itself in a frame that opens the veil (VEIL_ID)
 * and takes the camera.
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
  useScrollDrive({ holdId: TACO_STATION_ID });

  const live = mounted && !reducedMotion && webgl === true && !load.lost;
  // The probe's verdict is in once `webgl` is not null; until then the card
  // stays, as on the server.
  const still = mounted && webgl !== null && !live;
  const showCard = live ? !load.ready : !still;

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
    <div className="ciudad relative min-h-screen bg-[#05070a] text-text-primary">
      {/* Stage */}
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

      <Hud lines={HUD_LINES} still={still} />

      <Link
        to="/"
        className="fixed left-4 top-4 z-20 rounded border border-white/10 bg-[#05070a]/85 px-3 py-1.5 font-mono text-xs text-white/70 transition hover:text-white sm:left-6 sm:top-6"
      >
        ← back
      </Link>

      <main id="main-content" className="relative z-10">
        <section
          aria-labelledby="hero-name"
          className="flex min-h-screen items-center pb-24 pt-28"
        >
          <div className={CONTAINER}>
            {/* Starts at the container's left edge, like the stations, so the
              copy ends inside the opaque part of the stage veil. The grid is
              as wide as the column plus the card's track, so in the fallback
              the card sits next to the copy rather than at the far right. */}
            <div className="grid w-full max-w-[calc(var(--ciudad-column)_+_29rem)] grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
              <div
                className={cn(BAND, "max-lg:py-8 lg:max-w-(--ciudad-column)")}
              >
                <span className="section-label" lang="es">
                  // la ciudad medida
                </span>
                <h1
                  id="hero-name"
                  className="mt-4 font-mono text-5xl font-bold leading-[0.9] tracking-tight sm:text-7xl lg:text-8xl 2xl:text-9xl"
                >
                  {firstName}
                  <br />
                  <span className="text-accent">{lastName}</span>
                </h1>
                <p className="mt-6 font-mono text-sm tracking-wide text-accent/70 sm:text-base 2xl:text-lg">
                  {personal.title}
                </p>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-text-secondary md:text-xl lg:max-w-none 2xl:text-2xl">
                  {personal.heroTagline}
                </p>

                <dl
                  className="mt-10 grid max-w-md divide-x divide-border 2xl:max-w-lg"
                  style={{
                    gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))`,
                  }}
                >
                  {stats.map((s, i) => (
                    <div
                      key={s.label}
                      className={cn("pr-4 sm:pr-6", i > 0 && "pl-4 sm:pl-6")}
                    >
                      <dt className="mb-1 font-mono text-2xl font-bold text-accent sm:text-3xl 2xl:text-4xl">
                        {s.value}
                      </dt>
                      <dd className="text-balance font-mono text-[10px] uppercase tracking-wider text-text-muted sm:text-xs 2xl:text-[13px]">
                        {s.label}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
                  <a
                    href="#ahora"
                    lang="es"
                    className="group whitespace-nowrap rounded-lg border border-accent px-8 py-3.5 text-center font-mono text-sm text-accent transition-all duration-300 hover:bg-accent hover:text-bg 2xl:text-base"
                  >
                    Recorrer la ciudad
                    <span className="ml-2 inline-block transition-transform duration-300 group-hover:translate-y-1">
                      ↓
                    </span>
                  </a>
                  <Link
                    to="/lab/survey"
                    className="whitespace-nowrap rounded-lg border border-border px-8 py-3.5 text-center font-mono text-sm text-text-secondary transition-all duration-300 hover:border-accent hover:text-accent 2xl:text-base"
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
          </div>
        </section>

        <StationSection station={STATIONS[0]} total={STATIONS.length}>
          <StationSobreMi personal={personal} />
        </StationSection>
        <StationSection station={STATIONS[1]} total={STATIONS.length}>
          <StationAhora role={role} />
        </StationSection>
        <StationSection station={STATIONS[2]} total={STATIONS.length}>
          <StationTrayectoria
            roles={pastRoles(data.experience)}
            education={personal.education}
            skills={data.skills}
          />
        </StationSection>
        <StationProyectos
          station={STATIONS[3]}
          total={STATIONS.length}
          live={live}
          featured={projects.featured}
          more={projects.more}
        />
        <StationTaco
          station={STATIONS[4]}
          total={STATIONS.length}
          animate={mounted && !reducedMotion}
        />
        <StationSection station={STATIONS[5]} total={STATIONS.length}>
          <StationTestimonios testimonials={data.testimonials} />
        </StationSection>
        <StationSection station={STATIONS[6]} total={STATIONS.length}>
          <StationContacto personal={personal} />
        </StationSection>

        <footer className="pb-10 pt-4">
          <div className={CONTAINER}>
            <p
              className={cn(
                BAND,
                "font-mono text-[11px] leading-relaxed text-text-muted max-lg:py-4 lg:max-w-(--ciudad-column) 2xl:text-xs",
              )}
            >
              Elevation data —{" "}
              <span lang="es">
                Fuente: INEGI, Modelos Digitales de Elevación de alta resolución
                LiDAR 1.5 m
              </span>
              , sheets E14A39 B1–B4, 2020 edition. Building footprints ©
              Overture Maps Foundation / © OpenStreetMap contributors (ODbL).
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
};
