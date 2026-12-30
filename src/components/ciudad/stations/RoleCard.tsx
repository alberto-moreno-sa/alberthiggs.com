import type { ReactNode } from "react";
import type { Experience } from "~/lib/contentful";
import { Pill } from "~/components/ui/Pill";
import { ArrowUpRightIcon } from "~/components/ui/icons";
import { displayHost } from "../stationContent";
import { CHIP, EXTERNAL, ITEM, META, PANEL, SUBHEAD } from "./panel";

/**
 * One role, fully open: description, every achievement with its metric, the
 * stack, the company link.
 */
export const RoleCard = ({
  experience: e,
  picture,
}: {
  experience: Experience;
  /** Above everything else on the card. */
  picture?: ReactNode;
}) => (
  <article className={PANEL} aria-label={`${e.role} at ${e.company}`}>
    {picture}
    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h3 className="font-mono text-xl font-bold text-text-primary lg:text-2xl">
          {e.company}
        </h3>
        <p className="mt-0.5 text-sm font-medium text-accent/90 lg:text-base">
          {e.role}
        </p>
      </div>
      <span className="shrink-0 font-mono text-sm text-text-muted lg:text-base">
        {e.period}
      </span>
    </div>

    <p className={`mt-4 ${ITEM}`}>{e.description}</p>

    <h4 className={`${SUBHEAD} mt-6`}>Key Achievements</h4>
    <ul className="space-y-2.5 lg:space-y-3">
      {e.achievements.map((a) => (
        <li key={a.text} className="flex items-baseline gap-2.5">
          <span
            aria-hidden="true"
            className="h-1 w-1 shrink-0 translate-y-[-1px] rounded-full bg-accent"
          />
          <p className={ITEM}>
            {a.text}
            {a.metric ? (
              <span
                className={`ml-1.5 font-mono font-medium text-accent ${META}`}
              >
                {a.metric}
              </span>
            ) : null}
          </p>
        </li>
      ))}
    </ul>

    <h4 className={`${SUBHEAD} mt-6`}>Technologies</h4>
    <ul className="flex flex-wrap gap-2">
      {e.technologies.map((tech) => (
        <li key={tech}>
          <Pill size="md" className={CHIP}>
            {tech}
          </Pill>
        </li>
      ))}
    </ul>

    {e.website ? (
      <a
        href={e.website}
        {...EXTERNAL}
        className={`mt-5 inline-flex items-center gap-1.5 font-mono text-text-muted transition-colors hover:text-accent ${META}`}
      >
        {displayHost(e.website)}
        <ArrowUpRightIcon />
      </a>
    ) : null}
  </article>
);
