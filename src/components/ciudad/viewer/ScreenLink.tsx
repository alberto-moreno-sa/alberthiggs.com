import type { MouseEvent, ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { VIEWER_STATION_ID } from "../copy";
import { Glyph } from "./Glyph";
import { carryView } from "./carry";

/**
 * Between the page's frame and /visor, where the city fills the window. It
 * never takes the screen from the browser: the visitor's tabs stay where they
 * are. Going there keeps what the frame was looking at, so it is the same
 * picture getting larger; coming back, the frame opens as it always does.
 */
export const ScreenLink = ({
  full = false,
  className,
  children,
}: {
  /** Already on /visor: this is the way back. */
  full?: boolean;
  className?: string;
  /** What it says; without it, its pictogram. */
  children?: ReactNode;
}) => {
  const label = full ? "Back to the page" : "Open full screen";
  const named = children ? {} : { "aria-label": label, title: label };
  if (full)
    return (
      <Link to="/" hash={VIEWER_STATION_ID} {...named} className={className}>
        {children ?? <Glyph name="shrink" />}
      </Link>
    );
  return (
    <Link
      to="/visor"
      onClick={(e: MouseEvent) => {
        // In another tab there is nobody to hand the view to.
        if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) carryView();
      }}
      {...named}
      className={className}
    >
      {children ?? <Glyph name="grow" />}
    </Link>
  );
};
