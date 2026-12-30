import { cn } from "~/lib/cn";
import type { Opening } from "../opening";
import { Compass } from "./Compass";
import { Glyph } from "./Glyph";
import { MoveButton } from "./MoveButton";
import { BUTTON } from "./controls";
import { toggleFullscreen, useFullscreen } from "./fullscreen";

export const FullscreenButton = ({ className }: { className?: string }) => {
  const { possible, on } = useFullscreen();
  if (!possible) return null;
  const label = on ? "Leave full screen" : "Full screen";
  return (
    <button
      type="button"
      onClick={() => void toggleFullscreen()}
      aria-label={label}
      title={`${label} (F)`}
      className={cn(BUTTON, className)}
    >
      <Glyph name={on ? "shrink" : "grow"} />
    </button>
  );
};

/**
 * Every move of the camera in one place, laid out as they go: the arrows
 * move over the city the way the camera looks, the corners above turn it, the
 * ones below raise and lower it, the compass in the middle leads back, and
 * the column on the right zooms. A tap is a step; held, it keeps going.
 */
export const NavPad = ({
  opening,
  className,
}: {
  opening?: Opening;
  className?: string;
}) => (
  <div
    role="group"
    aria-label="Move the camera"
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
    <FullscreenButton className="ml-2 max-lg:hidden" />
  </div>
);
