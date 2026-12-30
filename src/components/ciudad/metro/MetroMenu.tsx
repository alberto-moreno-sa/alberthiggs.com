import { useEffect, useRef, useState } from "react";
import { cn } from "~/lib/cn";
import { HERO_ID, STATIONS } from "../copy";
import { PICTOGRAMS } from "./pictograms";
import { useMetroRide } from "./useMetroRide";

/*
 * The stops are equal columns, so the first is centred a sixteenth of the way
 * in and the last a sixteenth from the end: the rail runs between the two.
 */
const RAIL =
  "pointer-events-none absolute inset-x-[6.25%] top-7 h-[3px] -translate-y-1/2 rounded-full bg-accent/20";

/**
 * The page's menu: the eight stations as a metro line, always on top.
 *
 * Each stop is a link to its section, with a pictogram and a name, in Mexico
 * City's manner. The line fills behind a train that rides with the scroll
 * (useMetroRide); the stop the page is in is lit. With a pointer or the
 * keyboard on a stop, a hint under the bar says what is there.
 *
 * Below md the line is wider than the screen: it slides under the thumb, and
 * follows the page by itself when the stop changes. From lg the name leads
 * back to the top: it gets on at the first stop, once the hero's own is off
 * the screen, and until then the line has its place.
 *
 * Server-rendered whole. Without JavaScript the links work, with no train
 * moving and no stop lit.
 */
export const MetroMenu = ({
  firstName,
  lastName,
}: {
  firstName: string;
  lastName: string;
}) => {
  const stripRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stop = useMetroRide(trackRef);

  // Brings the stop to the middle of the strip; where the whole line fits
  // there is nothing to scroll and this does nothing. The observer calls once
  // on its own, and again when a phone is turned.
  useEffect(() => {
    const strip = stripRef.current;
    const here = strip?.querySelectorAll("li")[Math.max(0, stop)];
    if (!strip || !here) return;
    const centre = new ResizeObserver(() => {
      const view = strip.getBoundingClientRect();
      const box = here.getBoundingClientRect();
      const offCentre = box.left + box.width / 2 - (view.left + view.width / 2);
      strip.scrollTo({ left: strip.scrollLeft + offCentre });
    });
    centre.observe(strip);
    return () => centre.disconnect();
  }, [stop]);

  // A hint hangs over the page, so it can be sent away: with Escape, or by
  // taking the stop. The next stop pointed at or focused brings hints back.
  const [hushed, setHushed] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setHushed(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="metro fixed inset-x-0 top-0 z-30 h-(--ciudad-bar) border-b border-accent/20 bg-[#05070a] font-mono">
      <div className="mx-auto flex h-full w-full max-w-(--ciudad-container) md:px-6 lg:px-16">
        <div
          className={cn(
            "grid items-center transition-[grid-template-columns,opacity,visibility] duration-500 ease-out max-lg:hidden",
            stop < 0
              ? "invisible grid-cols-[0fr] opacity-0"
              : "grid-cols-[1fr] opacity-100",
          )}
        >
          <div className="min-w-0 overflow-hidden">
            <a
              href={`#${HERO_ID}`}
              aria-label={`${firstName} ${lastName}, back to the top`}
              className="mr-8 block whitespace-nowrap text-sm font-bold leading-tight tracking-tight text-text-primary underline-offset-2 transition-colors hover:text-accent focus-visible:underline focus-visible:outline-none"
            >
              {firstName} <span className="block text-accent">{lastName}</span>
            </a>
          </div>
        </div>

        <nav
          ref={stripRef}
          aria-label="Sections"
          className="min-w-0 flex-1 max-md:overflow-x-auto max-md:overscroll-x-contain max-md:scroll-px-10 max-md:px-4 max-md:[mask-image:linear-gradient(90deg,transparent,#000_22px,#000_calc(100%-34px),transparent)] max-md:[scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
        >
          <div ref={trackRef} className="relative h-full min-w-[40rem]">
            <span aria-hidden="true" className={RAIL}>
              <span className="absolute inset-y-0 left-0 w-[calc(var(--ride,0)*100%)] rounded-full bg-accent" />
              <span className="absolute left-[calc(var(--ride,0)*100%)] top-1/2 h-[9px] w-4 -translate-x-1/2 -translate-y-1/2 rounded-[3px] bg-[#ffc46b] shadow-[0_0_10px_2px_rgb(255_196_107/0.7)]" />
            </span>

            <ol className="grid h-full grid-cols-8">
              {STATIONS.map((station, i) => (
                <li
                  key={station.id}
                  className="group relative"
                  onPointerEnter={() => setHushed(false)}
                  onFocus={() => setHushed(false)}
                >
                  <a
                    href={`#${station.id}`}
                    onClick={() => setHushed(true)}
                    aria-current={i === stop ? "location" : undefined}
                    aria-describedby={`metro-${station.id}`}
                    className={cn(
                      "peer flex h-full flex-col items-center gap-1.5 rounded-lg pt-2.5 text-[11px] leading-4 transition-colors duration-200 hover:text-text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent lg:text-xs 2xl:text-[13px]",
                      i === stop ? "text-accent" : "text-text-muted",
                    )}
                  >
                    <span
                      className={cn(
                        "relative grid h-9 w-9 shrink-0 place-items-center rounded-[9px] border-[1.5px] transition duration-200 group-hover:-translate-y-0.5 group-hover:border-accent",
                        i === stop
                          ? "border-accent bg-accent text-[#05070a]"
                          : "bg-[#081016] text-accent",
                        i < stop && "border-accent",
                        i > stop && "border-accent/45",
                      )}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-[21px] w-[21px]"
                      >
                        <path d={PICTOGRAMS[station.id]} />
                      </svg>
                    </span>
                    <span>{station.label}</span>
                  </a>
                  {/* The link's description, so hidden from the reading
                      order: it would be heard twice. */}
                  <span
                    id={`metro-${station.id}`}
                    aria-hidden="true"
                    className={cn(
                      "invisible absolute left-1/2 top-full -translate-x-1/2 -translate-y-1 pt-2.5 opacity-0 transition duration-150 max-md:hidden",
                      !hushed &&
                        "group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 peer-focus-visible:visible peer-focus-visible:translate-y-0 peer-focus-visible:opacity-100",
                    )}
                  >
                    <span className="block whitespace-nowrap rounded border border-accent/35 bg-[#070b10] px-3 py-1.5 font-sans text-[13px] text-text-secondary">
                      {station.hint}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </nav>
      </div>
    </header>
  );
};
