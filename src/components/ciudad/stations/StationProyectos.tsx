import { useRef } from "react";
import type { ResolvedProject } from "~/lib/contentful";
import { Pill } from "~/components/ui/Pill";
import { ExternalLinkIcon, GitHubIcon } from "~/components/ui/icons";
import { CardPreview } from "../previews/CardPreview";
import { PreviewFrame } from "../previews/PreviewFrame";
import { previewFor } from "../previews/registry";
import type { Preview } from "../previews/scene";
import { useUnderHud } from "../useUnderHud";
import { CHIP, EXTERNAL, HEADING, ITEM, META, PANEL, SUBHEAD } from "./panel";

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
  preview,
  flyover,
}: {
  project: ResolvedProject;
  preview: Preview | null;
  flyover: boolean;
}) => (
  <article className={PANEL} aria-label={p.name}>
    {preview ? <CardPreview preview={preview} /> : null}
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {flyover ? (
          <Pill tone="accent-strong" className={CHIP}>
            The city above
          </Pill>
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
            <span className={`text-text-secondary ${META}`}>{h}</span>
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

/** "More Projects": the rest, one line each. */
const MoreProjects = ({ more }: { more: ResolvedProject[] }) => (
  <div className={`max-w-(--ciudad-column) ${PANEL}`}>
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
 * Station 04: the featured projects, each on its card with the flyover one
 * first, and the rest in one panel. What each one does is shown as well as
 * told: from `deck` up in a frame of its own over the city, beside its card
 * (PreviewFrame), below that at the top of the card itself. The city itself,
 * to be handled, is the next station (StationVisor).
 *
 * The frames scroll with their cards, so they pass under the HUD:
 * `onUnderHud` says when, for the page to clear it away.
 */
export const StationProyectos = ({
  featured,
  more,
  onUnderHud,
}: {
  featured: ResolvedProject[];
  more: ResolvedProject[];
  onUnderHud: (under: boolean) => void;
}) => {
  const framesRef = useRef<HTMLSpanElement>(null);
  useUnderHud(framesRef, onUnderHud);

  return (
    <>
      <div className="relative space-y-6 [--deck-gap:2rem]">
        {/* The stretch of page the frames take up. */}
        <span
          ref={framesRef}
          aria-hidden="true"
          className="absolute inset-y-0 right-0 w-px max-deck:hidden"
        />
        {featured.map((p, i) => {
          const preview = previewFor(p.githubUrl);
          return (
            <div
              key={p.slug}
              className="max-deck:max-w-(--ciudad-column) deck:grid deck:grid-cols-[var(--ciudad-column)_minmax(0,1fr)] deck:gap-x-(--deck-gap)"
            >
              <FeaturedCard project={p} preview={preview} flyover={i === 0} />
              {preview ? (
                <PreviewFrame
                  preview={preview}
                  name={p.name}
                  index={i + 1}
                  total={featured.length}
                />
              ) : null}
            </div>
          );
        })}
      </div>
      {more.length > 0 ? <MoreProjects more={more} /> : null}
    </>
  );
};
