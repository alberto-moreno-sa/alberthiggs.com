import { useState } from "react";
import type { Experience } from "~/lib/contentful";
import { cn } from "~/lib/cn";
import { DeckFrame, FrameLabel } from "../previews/DeckFrame";
import { displayHost, sitePicture } from "../stationContent";
import { RoleCard } from "./RoleCard";

/** Both images are lazy, so the hidden one never downloads. */
export const Role = ({
  experience: e,
  className,
}: {
  experience: Experience;
  className: string;
}) => {
  const [failed, setFailed] = useState(false);
  const src = failed ? undefined : sitePicture(e);
  const picture = (size: string) => (
    <img
      src={src}
      alt={`The ${e.company} website`}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      // Logos sit on the left: crop from the right.
      className={cn("block w-full object-cover object-[25%_0]", size)}
    />
  );

  return (
    <div
      className={cn(
        "max-deck:max-w-(--ciudad-column) deck:grid deck:gap-x-(--deck-gap)",
        className,
      )}
    >
      <RoleCard
        experience={e}
        picture={
          src ? (
            <div className="mb-5 overflow-hidden border-accent/25 max-sm:-mx-5 max-sm:-mt-5 max-sm:rounded-t-lg max-sm:border-b sm:rounded-md sm:border deck:hidden">
              {picture("aspect-[16/10] sm:aspect-[2/1]")}
            </div>
          ) : null
        }
      />
      {src ? (
        <DeckFrame className="self-start">
          <FrameLabel
            label="Website"
            name={e.website ? displayHost(e.website) : e.company}
          />
          <div className="p-3.5 pt-2.5">{picture("aspect-[16/10]")}</div>
        </DeckFrame>
      ) : null}
    </div>
  );
};
