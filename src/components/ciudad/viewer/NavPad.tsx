import { KEEP_CLEAR_ATTR } from "@alberthiggs/ciudad-viewer";
import { cn } from "~/lib/cn";
import type { Opening } from "../opening";
import { Compass } from "./Compass";
import { MoveButton } from "./MoveButton";
import { ScreenLink } from "./ScreenLink";
import { BUTTON } from "./controls";

/**
 * Every move of the camera in one place, laid out as they go: the arrows
 * move over the city the way the camera looks, the corners above turn it, the
 * ones below raise and lower it, the compass in the middle leads back, and
 * the column on the right zooms, over the way in and out of the whole window.
 * A tap is a step; held, it keeps going.
 */
export const NavPad = ({
  opening,
  full,
  className,
}: {
  opening?: Opening;
  /** On /visor, where the corner leads back to the page. */
  full?: boolean;
  className?: string;
}) => (
  <div
    role="group"
    aria-label="Move the camera"
    {...{ [KEEP_CLEAR_ATTR]: "" }}
    className={cn("grid-cols-[repeat(3,2.75rem)_auto] gap-1", className)}
  >
    <MoveButton what="left" />
    <MoveButton what="forward" />
    <MoveButton what="right" />
    <MoveButton what="in" className="ml-2" />
    <MoveButton what="slideLeft" />
    <Compass opening={opening} />
    <MoveButton what="slideRight" />
    <MoveButton what="out" className="ml-2" />
    <MoveButton what="down" />
    <MoveButton what="back" />
    <MoveButton what="up" />
    <ScreenLink full={full} className={cn(BUTTON, "ml-2 max-lg:hidden")} />
  </div>
);
