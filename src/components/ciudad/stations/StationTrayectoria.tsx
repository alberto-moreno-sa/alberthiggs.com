import type { Experience, SkillCategory } from "~/lib/contentful";
import { PANEL, SUBHEAD } from "./panel";
import { RoleCard } from "./RoleCard";

/** Station 02: every earlier role, then education, then the skill map. */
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
    <ol className="relative space-y-6 border-l border-border pl-6">
      {roles.map((e) => (
        <li key={`${e.company}-${e.period}`} className="relative">
          <span
            aria-hidden="true"
            className="absolute -left-[31px] top-6 h-3 w-3 rounded-full bg-accent ring-4 ring-[#05070a]"
          />
          <RoleCard experience={e} />
        </li>
      ))}
    </ol>

    {education ? (
      <div className={PANEL}>
        <h3 className={SUBHEAD}>Education</h3>
        <p className="text-sm text-text-secondary">{education}</p>
      </div>
    ) : null}

    {skills.length > 0 ? (
      <div className={PANEL}>
        <h3 className="font-mono text-lg font-semibold text-text-primary">
          Skills
        </h3>
        <div className="mt-4 space-y-5">
          {skills.map((category) => (
            <div key={category.title}>
              <div className="mb-2 flex items-baseline justify-between">
                <h4 className="font-mono text-sm font-semibold text-text-primary">
                  {category.title}
                </h4>
                <span className="font-mono text-xs text-text-muted">
                  {category.skills.length}
                </span>
              </div>
              <ul className="flex flex-wrap gap-2">
                {category.skills.map((skill) => (
                  <li
                    key={skill}
                    className="rounded-lg border border-border/30 bg-surface/60 px-3 py-1.5 text-xs font-medium text-text-secondary"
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
