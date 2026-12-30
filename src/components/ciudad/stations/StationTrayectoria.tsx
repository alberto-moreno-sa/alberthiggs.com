import type { Experience, SkillCategory } from "~/lib/contentful";
import { HEADING, ITEM, META, PANEL, SUBHEAD } from "./panel";
import { Role } from "./Role";

/** Station 03: every earlier role, then education, then the skill map. */
export const StationTrayectoria = ({
  roles,
  education,
  skills,
}: {
  roles: Experience[];
  education?: string;
  skills: SkillCategory[];
}) => (
  <>
    {/* The cards end where the column does: the timeline's rule and its
        padding (25 px) come out of theirs. */}
    <ol className="relative space-y-6 border-l border-border pl-6 max-deck:max-w-(--ciudad-column)">
      {roles.map((e) => (
        <li key={`${e.company}-${e.period}`} className="relative">
          <span
            aria-hidden="true"
            className="absolute -left-[31px] top-6 h-3 w-3 rounded-full bg-accent ring-4 ring-[#05070a]"
          />
          <Role
            experience={e}
            className="[--deck-gap:2rem] deck:grid-cols-[calc(var(--ciudad-column)-25px)_minmax(0,1fr)]"
          />
        </li>
      ))}
    </ol>

    {education ? (
      <div className={`max-w-(--ciudad-column) ${PANEL}`}>
        <h3 className={SUBHEAD}>Education</h3>
        <p className={ITEM}>{education}</p>
      </div>
    ) : null}

    {skills.length > 0 ? (
      <div className={`max-w-(--ciudad-column) ${PANEL}`}>
        <h3 className={HEADING}>Skills</h3>
        <div className="mt-4 space-y-5">
          {skills.map((category) => (
            <div key={category.title}>
              <div className="mb-2 flex items-baseline justify-between">
                <h4 className="font-mono text-sm font-semibold text-text-primary lg:text-base">
                  {category.title}
                </h4>
                <span className={`font-mono text-text-muted ${META}`}>
                  {category.skills.length}
                </span>
              </div>
              <ul className="flex flex-wrap gap-2">
                {category.skills.map((skill) => (
                  <li
                    key={skill}
                    className={`rounded-lg border border-border/30 bg-surface/60 px-3 py-1.5 font-medium text-text-secondary ${META}`}
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    ) : null}
  </>
);
