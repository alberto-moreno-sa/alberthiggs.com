import type { MouseEvent, ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { VIEWER_STATION_ID } from "../copy";
import { Glyph } from "./Glyph";
import { carryView } from "./carry";

export const ScreenLink = ({
  full = false,
  className,
  children,
}: {
  full?: boolean;
  className?: string;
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
        // Not when it opens in a new tab.
        if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) carryView();
      }}
      {...named}
      className={className}
    >
      {children ?? <Glyph name="grow" />}
    </Link>
  );
};
