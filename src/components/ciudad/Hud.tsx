import { HUD_LINES } from "./copy";
import {
  useFlightPath,
  useLoadState,
  useStation,
  useTraffic,
} from "./ciudadStore";
import { stationAt } from "./corridor";
import { formatMetres } from "./geojson";

/** Stations in index.json; shown before the client has fetched it. */
const DEFAULT_STATION_COUNT = 50;

/**
 * Instrument readout in the top-right corner.
 *
 * The three fixed lines are the facts and render on the server. The live
 * lines below them — active station with its projected coordinates, tiles
 * streamed so far, and the traffic on the streets with its source — update
 * from the store and are hidden from assistive tech, where a counter ticking
 * over on every scroll would only be noise. With `still` (StaticCity on the
 * stage) the stream line says so instead of counting tiles. The traffic is simulated over
 * OpenStreetMap's streets and the line says so; the city is measured, the
 * flow is not.
 */
const figure = (n: number): string => n.toLocaleString("en-US");
export const Hud = ({ still = false }: { still?: boolean }) => {
  const station = useStation();
  const path = useFlightPath();
  const load = useLoadState();
  const traffic = useTraffic();

  const count = path?.stations.length ?? DEFAULT_STATION_COUNT;
  const coords = path
    ? stationAt(station / Math.max(1, count - 1), path.stations)
    : null;

  const streamLine = still
    ? "VISTA FIJA · CAPTURA DEL VISOR EN VIVO"
    : load.source === "sample"
      ? "MUESTRA DETERMINISTA · 300 HUELLAS"
      : load.source === "lidar"
        ? `TILES ${String(load.tiles).padStart(2, "0")} / ${load.total} · ${(load.bytes / 1e6).toFixed(1)} MB`
        : "TILES — / — · 0.0 MB";

  return (
    <aside
      lang="es"
      aria-label="Datos del corredor"
      className="pointer-events-none fixed right-4 top-12 z-20 max-w-[min(92vw,36rem)] text-right font-mono text-[9px] uppercase leading-relaxed tracking-[0.1em] text-accent/80 sm:right-6 sm:top-6 sm:text-[11px] sm:tracking-[0.14em]"
    >
      {HUD_LINES.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p aria-hidden="true" className="mt-2 text-text-muted">
        ESTACIÓN {String(station).padStart(2, "0")} / {count - 1}
        {coords
          ? ` · E ${formatMetres(coords[0])} · N ${formatMetres(coords[1])}`
          : ""}
      </p>
      <p aria-hidden="true" className="text-text-muted">
        {streamLine}
      </p>
      {traffic ? (
        <>
          <p aria-hidden="true" className="text-text-muted max-sm:hidden">
            FLUJO SIMULADO · {figure(traffic.vehicles)} VEHÍCULOS ·{" "}
            {figure(traffic.people)} PEATONES
          </p>
          <p aria-hidden="true" className="text-text-muted">
            {Math.round(traffic.km)} KM DE VÍAS © OPENSTREETMAP
          </p>
        </>
      ) : null}
    </aside>
  );
};
