import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePrefersReducedMotion } from "~/hooks/usePrefersReducedMotion";
import { cn } from "~/lib/cn";
import type { Station } from "./copy";
import { BAND } from "./stations/panel";

/**
 * One stop along the corridor: a section at least a viewport tall, whose
 * content slides in when it reaches the middle band of the screen. The column
 * is capped at 40rem so the city stays in view beside it on wide screens; the
 * label and title sit on a band below lg, where no gradient covers them.
 *
 * Starts visible. The server has no idea where the viewport is, and a section
 * that ships hidden stays hidden for anyone without JavaScript. The observer's
 * first callback corrects the state right after mount; the sections that get
 * hidden by it are below the fold, so nothing on screen flickers.
 */
export const StationSection = ({
  station,
  total,
  children,
}: {
  station: Station;
  total: number;
  children: ReactNode;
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
    // Sections run taller than the viewport, so a ratio threshold could never
    // fire; a shrunken root is what "in the middle of the screen" means.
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
          "w-full transition-all duration-700 ease-out",
          active ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0",
        )}
      >
        {/* Outside the 40rem column: below lg its band then spans the whole
            viewport, not just the column. */}
        <header className={cn(BAND, "max-lg:py-5")}>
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
        </header>
        <div className="mt-8 max-w-[40rem] space-y-6">{children}</div>
      </div>
    </section>
  );
};
