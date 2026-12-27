import { useRef } from "react";
import type { ResolvedProject } from "~/lib/contentful";
import { cn } from "~/lib/cn";
import { Pill } from "~/components/ui/Pill";
import { ExternalLinkIcon, GitHubIcon } from "~/components/ui/icons";
import type { Station } from "../copy";
import { StationHeader } from "../StationHeader";
import { revealClass, useStationReveal } from "../useStationReveal";
import {
  CHIP,
  CONTAINER,
  EXTERNAL,
  HEADING,
  ITEM,
  META,
  PANEL,
  SUBHEAD,
} from "./panel";
import { ReformaFrame } from "./ReformaFrame";

const Links = ({ project: p }: { project: ResolvedProject }) => (
  <div className="flex shrink-0 items-center gap-3">
    {p.githubUrl ? (
      <a
        href={p.githubUrl}
        {...EXTERNAL}
        className="text-text-muted transition-colors hover:text-accent"
        aria-label={`View ${p.name} on GitHub`}
      >
        <GitHubIcon className="h-5 w-5" />
      </a>
    ) : null}
    {p.liveUrl ? (
      <a
        href={p.liveUrl}
        {...EXTERNAL}
        className="text-text-muted transition-colors hover:text-accent"
        aria-label={`View ${p.name} live`}
      >
        <ExternalLinkIcon className="h-5 w-5" />
      </a>
    ) : null}
  </div>
);

/** A featured project, fully open: long description, highlights, stack. */
const FeaturedCard = ({
  project: p,
  flyover,
}: {
  project: ResolvedProject;
  flyover: boolean;
}) => (
  <article className={PANEL} aria-label={p.name}>
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {flyover ? (
          <span lang="es">
            <Pill tone="accent-strong" className={CHIP}>
              La ciudad de arriba
            </Pill>
          </span>
        ) : null}
        {p.featured ? (
          <Pill tone="accent-strong" className={CHIP}>
            Featured
          </Pill>
        ) : null}
        <Pill className={CHIP}>{p.category}</Pill>
      </div>
      <Links project={p} />
    </div>
    <h3 className="mt-4 font-mono text-xl font-bold text-text-primary lg:text-2xl">
      {p.name}
    </h3>
    <p className={`mt-3 ${ITEM}`}>{p.longDescription}</p>
    {p.highlights.length > 0 ? (
      <ul className="mt-4 space-y-2">
        {p.highlights.map((h) => (
          <li key={h} className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
            />
            <span className={`text-text-muted ${META}`}>{h}</span>
          </li>
        ))}
      </ul>
    ) : null}
    <h4 className={`${SUBHEAD} mt-5`}>Technologies</h4>
    <ul className="flex flex-wrap gap-2">
      {p.technologies.map((tech) => (
        <li key={tech}>
          <Pill tone="accent" className={CHIP}>
            {tech}
          </Pill>
        </li>
      ))}
    </ul>
  </article>
);

/** The column the cards sit in, as StationSection lays it out. */
const COLUMN = "max-w-(--ciudad-column) space-y-6";

/** "More Projects": the rest, one line each. */
const MoreProjects = ({ more }: { more: ResolvedProject[] }) => (
  <div className={PANEL}>
    <h3 className={HEADING}>More Projects</h3>
    <ul className="mt-4 divide-y divide-border/40">
      {more.map((p) => (
        <li key={p.slug} className="py-4 first:pt-0 last:pb-0">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h4 className="font-mono text-sm font-semibold text-text-primary lg:text-base">
                {p.name}
              </h4>
              <p className={`mt-1 leading-relaxed text-text-secondary ${META}`}>
                {p.shortDescription}
              </p>
            </div>
            <Links project={p} />
          </div>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {p.technologies.map((tech) => (
              <li key={tech}>
                <Pill className={CHIP}>{tech}</Pill>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  </div>
);

/**
 * Station 04: the projects, with the city itself as the first one's demo.
 *
 * The flyover project's card comes first, in the column; under it, spanning
 * the container, the frame (ReformaFrame) through which the same wire the
 * page flies over is seen whole and handled. That was the home's "Reforma in
 * 3D" section and this page's own station 04; as a station it told the
 * card's story a second time, in the engineer's words. Here it is the live
 * proof next to the project it belongs to, told once. The other featured
 * projects and the rest follow, back in the column.
 */
export const StationProyectos = ({
  station,
  total,
  live,
  featured,
  more,
}: {
  station: Station;
  total: number;
  live: boolean;
  featured: ResolvedProject[];
  more: ResolvedProject[];
}) => {
  const ref = useRef<HTMLElement>(null);
  const active = useStationReveal(ref);
  const titleId = `${station.id}-title`;
  const [flyover, ...others] = featured;

  return (
    <section
      ref={ref}
      id={station.id}
      aria-labelledby={titleId}
      data-active={active}
      className="relative py-24"
    >
      <div className={cn(CONTAINER, revealClass(active))}>
        <StationHeader station={station} total={total} titleId={titleId} />
        {flyover ? (
          <div className={cn("mt-8", COLUMN)}>
            <FeaturedCard project={flyover} flyover />
          </div>
        ) : null}

        <ReformaFrame station={station} live={live} />

        {others.length > 0 || more.length > 0 ? (
          <div className={cn("mt-12", COLUMN)}>
            {others.map((p) => (
              <FeaturedCard key={p.slug} project={p} flyover={false} />
            ))}
            {more.length > 0 ? <MoreProjects more={more} /> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
};
