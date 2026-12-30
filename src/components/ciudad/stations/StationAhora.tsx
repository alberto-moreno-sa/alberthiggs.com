import type { Experience } from "~/lib/contentful";
import { BODY, PANEL } from "./panel";
import { Role } from "./Role";

/** Station 02: the current role in full; the About copy is station 01's. */
export const StationAhora = ({ role }: { role?: Experience }) =>
  role ? (
    <Role
      experience={role}
      className="[--deck-gap:2rem] deck:grid-cols-[var(--ciudad-column)_minmax(0,1fr)]"
    />
  ) : (
    <div className={`max-w-(--ciudad-column) ${PANEL}`}>
      <p className={BODY}>Between roles — see Trajectory for the record.</p>
    </div>
  );
