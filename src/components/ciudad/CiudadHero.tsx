import { useEffect, useState } from "react";
import { Link, getRouteApi } from "@tanstack/react-router";
import { useHashLanding } from "~/hooks/useHashLanding";
import { usePrefersReducedMotion } from "~/hooks/usePrefersReducedMotion";
import { cn } from "~/lib/cn";
import { jsonLd, profilePage } from "~/lib/seo";
import {
  Hud,
  ciudadStore,
  useLoadState,
  useScrollDrive,
} from "@alberthiggs/ciudad-viewer";
import { CoordinatesCard } from "./CoordinatesCard";
import { HERO_ID, HUD_LINES, STATIONS, TACO_STATION_ID } from "./copy";
import { MetroMenu } from "./metro/MetroMenu";
import { Stage } from "./Stage";
import { useStageMode } from "./useStageMode";
import {
  currentRole,
  heroStats,
  orderProjects,
  pastRoles,
} from "./stationContent";
import { StationSection } from "./StationSection";
import { StationAhora } from "./stations/StationAhora";
import { CastleWindow } from "./stations/CastleWindow";
import { StationContacto } from "./stations/StationContacto";
import { StationProyectos } from "./stations/StationProyectos";
import { StationSobreMi } from "./stations/StationSobreMi";
import { StationTaco } from "./stations/StationTaco";
import { StationTestimonios } from "./stations/StationTestimonios";
import { StationTrayectoria } from "./stations/StationTrayectoria";
import { StationVisor } from "./stations/StationVisor";
import { BAND, CONTAINER, HUD_PLATE } from "./stations/panel";

const route = getRouteApi("/");

export const CiudadHero = () => {
  const data = route.useLoaderData();
  const { personal } = data;
  const [firstName, ...rest] = personal.name.split(" ");
  const lastName = rest.join(" ");
  const stats = heroStats(personal);
  const role = currentRole(data.experience);
  const projects = orderProjects(data.projects);

  const { mounted, live, still } = useStageMode();
  const reducedMotion = usePrefersReducedMotion();
  const load = useLoadState();
  useScrollDrive({ holdId: TACO_STATION_ID });
  useHashLanding();

  const showCard = live ? !load.ready : !still;

  // Hidden, not unmounted, so the copy above it doesn't jump.
  const [cardHidden, setCardHidden] = useState(false);
  useEffect(() => {
    if (showCard) {
      setCardHidden(false);
      return;
    }
    const t = setTimeout(() => setCardHidden(true), 800);
    return () => clearTimeout(t);
  }, [showCard]);

  useEffect(() => () => ciudadStore.resetAll(), []);

  return (
    <div className="ciudad relative min-h-screen bg-[#05070a] text-text-primary">
      {/* Not in the route's head: server.ts writes inline scripts there and hydration would mismatch this one. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(profilePage(personal)) }}
      />
      <Stage live={live} still={still} />

      <MetroMenu firstName={firstName} lastName={lastName} />

      <main id="main-content" className="relative z-10">
        <section
          id={HERO_ID}
          aria-labelledby="hero-name"
          className="flex min-h-screen items-center pb-24 pt-28 max-[23rem]:pt-36 sm:max-lg:pt-52 short:pb-4 short:pt-24"
        >
          <div className={CONTAINER}>
            <div className="grid w-full max-w-[calc(var(--ciudad-column)_+_29rem)] grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
              <div
                className={cn(BAND, "max-lg:py-8 lg:max-w-(--ciudad-column)")}
              >
                <span className="section-label">// the measured city</span>
                <h1
                  id="hero-name"
                  className="mt-4 font-mono text-5xl font-bold leading-[0.9] tracking-tight sm:text-7xl lg:text-[clamp(4.5rem,12.4vh,6rem)] 2xl:text-[clamp(4.5rem,13vh,8rem)] short:mt-3"
                >
                  {/* The space keeps the two names apart for crawlers. */}
                  {`${firstName} `}
                  <br />
                  <span className="text-accent">{lastName}</span>
                </h1>
                <p className="mt-6 font-mono text-sm tracking-wide text-accent/90 sm:text-base 2xl:text-lg short:mt-4">
                  {personal.title}
                </p>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-text-secondary md:text-xl lg:max-w-none 2xl:text-2xl short:mt-4 short:text-lg">
                  {personal.heroTagline}
                </p>

                <dl
                  className="mt-10 grid max-w-md divide-x divide-border 2xl:max-w-lg short:mt-6"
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

                <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap short:mt-6">
                  <a
                    href="#ahora"
                    className="group whitespace-nowrap rounded-lg border border-accent px-8 py-3.5 text-center font-mono text-sm text-accent transition-all duration-300 hover:bg-accent hover:text-bg 2xl:text-base"
                  >
                    Walk the city
                    <span className="ml-2 inline-block transition-transform duration-300 group-hover:translate-y-1">
                      ↓
                    </span>
                  </a>
                  <Link
                    to="/visor"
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
        <StationSection station={STATIONS[1]} total={STATIONS.length} wide>
          <StationAhora role={role} />
        </StationSection>
        <StationSection station={STATIONS[2]} total={STATIONS.length} wide>
          <StationTrayectoria
            roles={pastRoles(data.experience)}
            education={personal.education}
            skills={data.skills}
          />
        </StationSection>
        <StationSection station={STATIONS[3]} total={STATIONS.length} wide>
          <StationProyectos featured={projects.featured} more={projects.more} />
        </StationSection>
        <StationVisor
          station={STATIONS[4]}
          total={STATIONS.length}
          live={live}
        />
        <StationTaco
          station={STATIONS[5]}
          total={STATIONS.length}
          animate={mounted && !reducedMotion}
        />
        <StationSection station={STATIONS[6]} total={STATIONS.length}>
          <StationTestimonios testimonials={data.testimonials} />
        </StationSection>
        <StationSection station={STATIONS[7]} total={STATIONS.length}>
          <StationContacto personal={personal} />
          {live ? <CastleWindow /> : null}
        </StationSection>

        <footer className="pb-10 pt-4">
          <div className={CONTAINER}>
            <p
              className={cn(
                BAND,
                "font-mono text-[11px] leading-relaxed text-text-muted max-lg:py-4 lg:max-w-(--ciudad-column) 2xl:text-xs",
              )}
            >
              Elevation data — INEGI, high-resolution LiDAR digital elevation
              models, 1.5 m, sheets E14A39 B1–B4, 2020 edition. Building
              footprints © Overture Maps Foundation / © OpenStreetMap
              contributors (ODbL). Streets © OpenStreetMap contributors (ODbL).
            </p>
          </div>
        </footer>
      </main>

      <Hud
        lines={HUD_LINES}
        still={still}
        className={cn(
          HUD_PLATE,
          "legacy-hidden absolute! top-[calc(var(--ciudad-bar)+1rem)]! low:[&>p[aria-hidden]]:hidden",
        )}
      />
    </div>
  );
};
