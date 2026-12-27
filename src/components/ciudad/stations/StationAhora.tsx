import type { Experience } from "~/lib/contentful";
import { BODY, PANEL } from "./panel";
import { RoleCard } from "./RoleCard";

/** Station 02: the current role in full; the About copy is station 01's. */
export const StationAhora = ({ role }: { role?: Experience }) =>
  role ? (
    <RoleCard experience={role} />
  ) : (
    <div className={PANEL}>
      <p className={BODY}>Between roles — see Trajectory for the record.</p>
    </div>
  );
