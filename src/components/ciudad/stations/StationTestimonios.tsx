import type { Testimonial } from "~/lib/contentful";
import { ArrowUpRightIcon } from "~/components/ui/icons";
import { initials } from "../stationContent";
import { BODY, EXTERNAL, ITEM, META, PANEL } from "./panel";

const Quote = ({ t }: { t: Testimonial }) => {
  const body = (
    <>
      <blockquote className={`${ITEM} italic`}>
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
          <div className="text-sm font-semibold text-text-primary lg:text-base">
            {t.name}
          </div>
          <div className={`text-text-muted ${META}`}>
            {t.role} @ {t.company}
          </div>
        </div>
        {t.linkedInUrl ? (
          <span
            className={`flex items-center gap-1 font-mono text-text-muted transition-colors group-hover:text-accent ${META}`}
          >
            View profile
            <ArrowUpRightIcon />
          </span>
        ) : null}
      </div>
    </>
  );
  const shell =
    "group block border-t border-white/10 pt-6 first:border-t-0 first:pt-0";
  return t.linkedInUrl ? (
    <a href={t.linkedInUrl} {...EXTERNAL} className={shell}>
      {body}
    </a>
  ) : (
    <div className={shell}>{body}</div>
  );
};

/**
 * Station 06: who vouches — the home's testimonials, one under another in
 * the column (the home lays them out three abreast; here the column is the
 * width of a quote). With none in the CMS the panel says so rather than
 * leaving a numbered stop empty.
 */
export const StationTestimonios = ({
  testimonials,
}: {
  testimonials: Testimonial[];
}) =>
  testimonials.length > 0 ? (
    <div className={`${PANEL} space-y-6`}>
      {testimonials.map((t) => (
        <Quote key={t.name} t={t} />
      ))}
    </div>
  ) : (
    <div className={PANEL}>
      <p className={BODY}>
        Recommendations are synced from LinkedIn; none yet.
      </p>
    </div>
  );
