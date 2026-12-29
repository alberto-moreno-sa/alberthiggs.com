import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { cn } from "~/lib/cn";
import type { ResolvedProject } from "~/lib/contentful";
import { activeCard } from "./activeCard";
import { PreviewCanvas } from "./PreviewCanvas";
import { previewFor } from "./registry";

/** Where the frame stops under the HUD, whose last line ends 160 px down. */
const UNDER_HUD = 176;

const CORNERS = [
  "-left-px -top-px border-l border-t",
  "-right-px -top-px border-r border-t",
  "-bottom-px -left-px border-b border-l",
  "-bottom-px -right-px border-b border-r",
];

/**
 * From `deck` up: one frame over the city, beside the cards, that stays put while
 * they scroll and shows the project whose card is level with its middle — the
 * two are joined there by a line. A project without a preview leaves the city
 * as it is.
 *
 * Once the last card is over, the frame leaves with it, up through the HUD:
 * `onUnderHud` says when, for the page to clear the HUD away.
 */
export const PreviewDeck = ({
  projects,
  cardsRef,
  onUnderHud,
}: {
  projects: ResolvedProject[];
  /** The column of cards: one child for each project, in order. */
  cardsRef: RefObject<HTMLDivElement | null>;
  onUnderHud: (under: boolean) => void;
}) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState<readonly string[]>([]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      const box = frameRef.current?.getBoundingClientRect();
      const cards = cardsRef.current?.children;
      if (!box || !cards) return;
      // Hidden below `deck`: no size, nothing beside the cards.
      const shown = box.height > 0;
      onUnderHud(shown && box.top < UNDER_HUD - 8 && box.bottom > 0);
      if (!shown) return;
      const tops = Array.from(cards, (c) => c.getBoundingClientRect().top);
      setActive(activeCard(tops, box.top + box.height / 2));
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      onUnderHud(false);
    };
  }, [cardsRef, onUnderHud]);

  const project = projects[active];
  const slug = project?.slug;
  const fail = useCallback(() => {
    if (slug) setFailed((list) => [...list, slug]);
  }, [slug]);
  const preview =
    project && !failed.includes(project.slug)
      ? previewFor(project.githubUrl)
      : null;
  const count = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="legacy-hidden max-deck:hidden noscript:hidden">
      <div
        ref={frameRef}
        style={{ top: UNDER_HUD }}
        className={cn(
          "sticky flex aspect-[8/7] max-h-[calc(100vh-13rem)] w-full flex-col border border-accent/35 bg-[#05070a]/94 transition-opacity duration-300",
          !preview && "opacity-0",
        )}
      >
        {CORNERS.map((corner) => (
          <span
            key={corner}
            aria-hidden="true"
            className={cn("absolute h-3.5 w-3.5 border-accent", corner)}
          />
        ))}
        <span
          aria-hidden="true"
          className="absolute right-full top-1/2 h-px w-(--deck-gap) bg-linear-to-r from-accent to-accent/35 before:absolute before:-left-[3px] before:-top-[3px] before:h-[7px] before:w-[7px] before:rounded-full before:bg-accent"
        />
        {preview ? (
          <>
            <p className="flex justify-between gap-4 whitespace-nowrap px-3.5 pt-2.5 font-mono text-[11px] uppercase tracking-[0.1em]">
              <span className="text-accent/90">
                Preview {count(active + 1)} / {count(projects.length)}
              </span>
              <span className="text-text-muted">{project.name}</span>
            </p>
            <PreviewCanvas
              key={project.slug}
              preview={preview}
              onError={fail}
              className="min-h-0 flex-1"
            />
          </>
        ) : null}
      </div>
    </div>
  );
};
