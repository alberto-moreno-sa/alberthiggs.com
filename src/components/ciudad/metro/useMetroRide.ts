import { useEffect, useState, type RefObject } from "react";
import { STATIONS } from "../copy";
import { ARRIVAL, rideAt } from "./ride";

/**
 * Sections are measured on every read: the page keeps growing after hydration.
 */
export const useMetroRide = (
  trackRef: RefObject<HTMLElement | null>,
): number => {
  const [stop, setStop] = useState(-1);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const sections = STATIONS.flatMap(
      ({ id }) => document.getElementById(id) ?? [],
    );

    const read = () => {
      const ride = rideAt(
        sections.map((s) => s.getBoundingClientRect()),
        window.innerHeight * ARRIVAL,
      );
      track.style.setProperty("--ride", ride.progress.toFixed(4));
      setStop(ride.stop);
    };

    let frame = 0;
    const onMove = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };

    const grown = new ResizeObserver(onMove);
    grown.observe(document.body);
    window.addEventListener("scroll", onMove, { passive: true });
    window.addEventListener("resize", onMove);
    return () => {
      cancelAnimationFrame(frame);
      grown.disconnect();
      window.removeEventListener("scroll", onMove);
      window.removeEventListener("resize", onMove);
    };
  }, [trackRef]);

  return stop;
};
