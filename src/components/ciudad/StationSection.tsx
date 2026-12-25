import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "~/hooks/usePrefersReducedMotion";
import { cn } from "~/lib/cn";
import type { Station } from "./copy";

/**
 * One stop along the corridor: a viewport-tall section whose copy slides in
 * when it reaches the middle band of the screen.
 *
 * Starts visible. The server has no idea where the viewport is, and a section
 * that ships hidden stays hidden for anyone without JavaScript. The observer's
 * first callback corrects the state right after mount; the sections that get
 * hidden by it are below the fold, so nothing on screen flickers.
 */
export const StationSection = ({
  station,
  total,
}: {
  station: Station;
  total: number;
}) => {
  const ref = useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (reducedMotion) {
      setActive(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    // Sections can be taller than the viewport on phones, so a ratio
    // threshold could never fire; a shrunken root is what "in the middle
    // of the screen" actually means.
    const observer = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { threshold: 0, rootMargin: "-22% 0px -22% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const titleId = `${station.id}-title`;

  return (
    <section
      ref={ref}
      id={station.id}
      aria-labelledby={titleId}
      data-active={active}
      className="relative flex min-h-screen items-center px-6 py-24 sm:px-10 lg:px-16"
    >
      <div
        className={cn(
          "w-full max-w-xl transition-all duration-700 ease-out",
          active ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0",
        )}
      >
        <p
          lang="es"
          className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent/70"
        >
          Estación {station.index} / {String(total).padStart(2, "0")} ·{" "}
          {station.label}
        </p>
        <h2
          id={titleId}
          className="mt-3 font-mono text-3xl font-bold tracking-tight sm:text-4xl"
        >
          {station.title}
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-text-secondary">
          {station.body}
        </p>
        <div
          aria-hidden="true"
          className="mt-8 grid grid-cols-3 gap-3 rounded-lg border border-dashed border-accent/25 p-4 font-mono text-[10px] uppercase tracking-wider text-text-muted"
        >
          <div className="h-16 rounded border border-border/60" />
          <div className="h-16 rounded border border-border/60" />
          <div className="h-16 rounded border border-border/60" />
          <span className="col-span-3">content block · to be designed</span>
        </div>
      </div>
    </section>
  );
};
