import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import {
  ciudadStore,
  holdNudge,
  nudge,
  releaseNudge,
  type Nudge,
} from "@alberthiggs/ciudad-viewer";
import { cn } from "~/lib/cn";
import { Glyph } from "./Glyph";
import { BUTTON } from "./controls";

const NAMES: Record<Nudge, string> = {
  forward: "Move ahead",
  back: "Move back",
  slideLeft: "Move left",
  slideRight: "Move right",
  left: "Turn left",
  right: "Turn right",
  up: "Look from higher",
  down: "Look from lower",
  in: "Zoom in",
  out: "Zoom out",
};

export const MoveButton = ({
  what,
  className,
}: {
  what: Nudge;
  className?: string;
}) => {
  /** Holding already moved the camera: skip the click that ends it. */
  const drove = useRef(false);

  const letGo = () => {
    if (releaseNudge(what)) drove.current = true;
  };
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    drove.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    holdNudge(what);
  };
  const onClick = (e: MouseEvent) => {
    const done = drove.current;
    drove.current = false;
    // detail 0 is a keyboard click.
    if (done && e.detail > 0) return;
    ciudadStore.setViewer(
      nudge(ciudadStore.getViewer(), what, ciudadStore.getPath()),
    );
  };
  useEffect(
    () => () => {
      releaseNudge(what);
    },
    [what],
  );

  return (
    <button
      type="button"
      aria-label={NAMES[what]}
      title={NAMES[what]}
      onPointerDown={onPointerDown}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onLostPointerCapture={letGo}
      onContextMenu={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(BUTTON, "touch-none select-none", className)}
    >
      <Glyph name={what} />
    </button>
  );
};
