import type { PersonalInfo, Testimonial } from "~/lib/contentful";
import { ArrowUpRightIcon, GitHubIcon } from "~/components/ui/icons";
import { initials } from "../stationContent";
import { EXTERNAL, PANEL } from "./panel";

const linkClass =
  "inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 font-mono text-sm text-text-secondary transition-all duration-300 hover:border-accent hover:text-accent";

const Quote = ({ t }: { t: Testimonial }) => {
  const body = (
    <>
      <blockquote className="text-sm italic leading-relaxed text-text-secondary">
        &ldquo;{t.quote}&rdquo;
      </blockquote>
      <div className="mt-5 flex items-center gap-3 border-t border-border/30 pt-4">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-accent/20 bg-accent/10 font-mono text-xs font-bold text-accent"
        >
          {initials(t.name)}
        </span>
        <div className="flex-1">
          <div className="text-sm font-semibold text-text-primary">
            {t.name}
          </div>
          <div className="text-xs text-text-muted">
            {t.role} @ {t.company}
          </div>
        </div>
        {t.linkedInUrl ? (
          <span className="flex items-center gap-1 font-mono text-xs text-text-muted transition-colors group-hover:text-accent">
            View profile
            <ArrowUpRightIcon />
          </span>
        ) : null}
      </div>
    </>
  );
  const shell = "group block border-t border-white/10 pt-6";
  return t.linkedInUrl ? (
    <a href={t.linkedInUrl} {...EXTERNAL} className={shell}>
      {body}
    </a>
  ) : (
    <div className={shell}>{body}</div>
  );
};

/** Station 04: the ways to reach Alberto, as the home lists them, and who vouches. */
export const StationContacto = ({
  personal,
  testimonials,
}: {
  personal: PersonalInfo;
  testimonials: Testimonial[];
}) => (
  <>
    <div className={PANEL}>
      {/* Same copy as the home's Contact section. */}
      <p className="text-base leading-relaxed text-text-secondary">
        I&apos;m always open to discussing new opportunities, interesting
        projects, and collaborations. Whether you&apos;re looking for a senior
        engineer to lead your frontend architecture or want to discuss
        technology, feel free to reach out.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={`mailto:${personal.email}`}
          className="inline-flex items-center gap-2 rounded-lg border border-accent px-5 py-2.5 font-mono text-sm text-accent transition-all duration-300 hover:bg-accent hover:text-bg"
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

    {testimonials.length > 0 ? (
      <div className={`${PANEL} space-y-6`}>
        <h3 className="font-mono text-lg font-semibold text-text-primary">
          Testimonials
        </h3>
        {testimonials.map((t) => (
          <Quote key={t.name} t={t} />
        ))}
      </div>
    ) : null}
  </>
);
