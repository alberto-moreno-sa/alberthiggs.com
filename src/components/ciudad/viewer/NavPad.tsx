import { KEEP_CLEAR_ATTR } from "@alberthiggs/ciudad-viewer";
import { cn } from "~/lib/cn";
import type { Opening } from "../opening";
import { Compass } from "./Compass";
import { MoveButton } from "./MoveButton";
import { ScreenLink } from "./ScreenLink";
import { BUTTON } from "./controls";

export const NavPad = ({
  opening,
  full,
  className,
}: {
  opening?: Opening;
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
