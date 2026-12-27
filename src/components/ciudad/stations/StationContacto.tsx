import type { PersonalInfo } from "~/lib/contentful";
import { ArrowUpRightIcon, GitHubIcon } from "~/components/ui/icons";
import { BODY, EXTERNAL, PANEL } from "./panel";

const linkClass =
  "inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 font-mono text-sm text-text-secondary transition-all duration-300 hover:border-accent hover:text-accent lg:text-base";

/** Station 07: the ways to reach Alberto, as the home lists them. */
export const StationContacto = ({ personal }: { personal: PersonalInfo }) => (
  <div className={PANEL}>
    {/* Same copy as the home's Contact section. */}
    <p className={BODY}>
      I&apos;m always open to discussing new opportunities, interesting
      projects, and collaborations. Whether you&apos;re looking for a senior
      engineer to lead your frontend architecture or want to discuss technology,
      feel free to reach out.
    </p>
    <div className="mt-6 flex flex-wrap gap-3">
      <a
        href={`mailto:${personal.email}`}
        className="inline-flex items-center gap-2 rounded-lg border border-accent px-5 py-2.5 font-mono text-sm text-accent transition-all duration-300 hover:bg-accent hover:text-bg lg:text-base"
      >
        {personal.email}
      </a>
      {personal.githubUrl ? (
        <a href={personal.githubUrl} {...EXTERNAL} className={linkClass}>
          <GitHubIcon className="h-4 w-4" />
          GitHub
        </a>
      ) : null}
      {personal.linkedinUrl ? (
        <a href={personal.linkedinUrl} {...EXTERNAL} className={linkClass}>
          LinkedIn
          <ArrowUpRightIcon />
        </a>
      ) : null}
      {personal.phone ? (
        <a href={`tel:${personal.phone}`} className={linkClass}>
          {personal.phone}
        </a>
      ) : null}
      <a href="/resume" {...EXTERNAL} className={linkClass}>
        Download Resume
      </a>
    </div>
  </div>
);
