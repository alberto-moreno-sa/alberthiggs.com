import type { Experience, PersonalInfo } from "~/lib/contentful";
import { PANEL } from "./panel";
import { RoleCard } from "./RoleCard";

/** Station 01: the current role in full, then the About copy. */
export const StationAhora = ({
  personal,
  role,
}: {
  personal: PersonalInfo;
  role?: Experience;
}) => (
  <>
    {role ? <RoleCard experience={role} /> : null}

    <div className={PANEL}>
      <h3 className="font-mono text-lg font-semibold text-text-primary">
        About Me
      </h3>
      <div className="mt-4 space-y-4">
        {personal.bio.map((paragraph) => (
          <p
            key={paragraph}
            className="text-base leading-relaxed text-text-secondary"
          >
            {paragraph}
          </p>
        ))}
      </div>
      {personal.highlights.length > 0 ? (
        <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {personal.highlights.map((item) => (
            <li key={item} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
              />
              <span className="text-sm text-text-secondary">{item}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  </>
);
