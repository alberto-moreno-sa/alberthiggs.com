import {
  useFlightPath,
  useViewer,
  viewerBearing,
} from "@alberthiggs/ciudad-viewer";
import type { Opening } from "../opening";
import { BUTTON, openView } from "./controls";

/** Which way is north from where the camera looks; pressed, it takes the camera back to where the viewer opened. */
export const Compass = ({ opening }: { opening?: Opening }) => {
  const viewer = useViewer();
  const path = useFlightPath();
  const bearing = path ? (viewerBearing(viewer, path) * 180) / Math.PI : 0;
  return (
    <button
      type="button"
      onClick={() => openView(opening)}
      aria-label="Back to the opening view"
      title="Back to the opening view"
      className={BUTTON}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="h-7 w-7"
        style={{ transform: `rotate(${(-bearing).toFixed(1)}deg)` }}
      >
        <path d="M12 2.5 15.2 12H8.8z" className="fill-accent" />
        <path
          d="M15.2 12 12 21.5 8.8 12"
          className="fill-none stroke-current opacity-60"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
};
