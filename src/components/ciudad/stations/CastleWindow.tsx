import { useRef } from "react";
import { useVeilHole } from "@alberthiggs/ciudad-viewer";
import { cn } from "~/lib/cn";
import { CORNERS } from "./panel";

const VIEW = { x: 0.5, y: 0.48, zoom: 0.7, span: 0.86 };

export const CastleWindow = () => {
  const ref = useRef<HTMLDivElement>(null);
  useVeilHole(ref, true, VIEW);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="relative h-[52svh] min-h-64 max-w-(--ciudad-column) border border-accent/35 lg:hidden"
    >
      {CORNERS.map((corner) => (
        <span
          key={corner}
          className={cn("absolute h-3.5 w-3.5 border-accent", corner)}
        />
      ))}
      <p className="absolute left-2 top-2 bg-[#05070a]/85 px-1.5 py-1 font-mono text-[11px] uppercase leading-none tracking-[0.1em] text-accent">
        Castillo de Chapultepec
      </p>
    </div>
  );
};
