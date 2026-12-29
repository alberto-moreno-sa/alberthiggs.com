import {
  HERO_COORDS,
  formatCoords,
  heroPoint,
} from "@alberthiggs/ciudad-viewer";
import { cn } from "~/lib/cn";

/**
 * The static stand-in for the city: the hero as a GeoJSON point.
 *
 * Rendered on the server, so the page carries it with no JavaScript at all;
 * kept on the client when the user asked for reduced motion or the browser has
 * no WebGL; and shown briefly before the canvas paints, where it dissolves into
 * the measured city behind it.
 */
export const CoordinatesCard = ({
  name,
  role,
  className = "",
}: {
  name: string;
  role: string;
  className?: string;
}) => {
  const point = heroPoint({ name, role });
  const { properties: p } = point;

  return (
    <figure
      className={cn(
        "relative w-full max-w-md rounded-lg border border-accent/20 bg-[#05070a]/80 p-5 font-mono text-xs shadow-[0_0_80px_-20px_rgba(102,217,237,0.35)] backdrop-blur transition-opacity duration-700",
        className,
      )}
    >
      <figcaption className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-accent/90">
        <span>GeoJSON · Point</span>
        <span>{formatCoords(HERO_COORDS.lat, HERO_COORDS.lon)}</span>
      </figcaption>

      {/* A reticle, not a map: the point is the whole claim. */}
      <svg
        viewBox="0 0 120 120"
        className="mx-auto my-4 h-28 w-28 text-accent"
        aria-hidden="true"
      >
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.6"
          strokeDasharray="3 6"
          opacity="0.5"
        />
        <circle
          cx="60"
          cy="60"
          r="30"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.6"
          opacity="0.7"
        />
        <path
          d="M60 2v26M60 92v26M2 60h26M92 60h26"
          stroke="currentColor"
          strokeWidth="0.8"
          opacity="0.8"
        />
        <circle cx="60" cy="60" r="2.4" fill="currentColor" />
      </svg>

      <pre className="overflow-x-auto whitespace-pre leading-relaxed text-text-secondary">
        {"{\n"}
        {'  "type": '}
        <span className="text-text-primary">&quot;Feature&quot;</span>
        {",\n"}
        {'  "geometry": { "type": '}
        <span className="text-text-primary">&quot;Point&quot;</span>
        {", \n"}
        {'    "coordinates": ['}
        <span className="text-accent">{point.geometry.coordinates[0]}</span>
        {", "}
        <span className="text-accent">{point.geometry.coordinates[1]}</span>
        {"] },\n"}
        {'  "properties": {\n'}
        {'    "name": '}
        <span className="text-text-primary">&quot;{p.name}&quot;</span>
        {",\n"}
        {'    "role": '}
        <span className="text-text-primary">&quot;{p.role}&quot;</span>
        {",\n"}
        {'    "buildings_measured": '}
        <span className="text-accent">{p.buildings_measured}</span>
        {",\n"}
        {'    "city_size_mb": '}
        <span className="text-accent">{p.city_size_mb}</span>
        {"\n  }\n}"}
      </pre>
    </figure>
  );
};
