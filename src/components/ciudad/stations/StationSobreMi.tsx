import type { PersonalInfo } from "~/lib/contentful";
import { BODY, PANEL } from "./panel";

/** Station 01: the home's About copy — the bio, then the highlights. */
export const StationSobreMi = ({ personal }: { personal: PersonalInfo }) => (
  <div className={PANEL}>
    <div className="space-y-4">
      {personal.bio.map((paragraph) => (
        <p key={paragraph} className={BODY}>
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
            <span className="text-sm text-text-secondary lg:text-base">
              {item}
            </span>
          </li>
        ))}
      </ul>
    ) : null}
  </div>
);
