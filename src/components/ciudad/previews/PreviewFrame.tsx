import { useCallback, useState } from "react";
import { DeckFrame, FrameLabel } from "./DeckFrame";
import { PreviewCanvas } from "./PreviewCanvas";
import type { Preview } from "./scene";

/**
 * From `deck` up: a project's preview in a frame over the city, beside its
 * card and as tall as it (DeckFrame). What is inside is out of
 * the flow, so it is the card that sets the height and never the canvas.
 */
export const PreviewFrame = ({
  preview,
  name,
  index,
  total,
}: {
  preview: Preview;
  name: string;
  /** From 1, as the header prints it. */
  index: number;
  total: number;
}) => {
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  if (failed) return null;
  const count = (n: number) => String(n).padStart(2, "0");

  return (
    <DeckFrame className="legacy-hidden min-h-80 noscript:hidden">
      <div className="absolute inset-0 flex flex-col">
        <FrameLabel
          label={`Preview ${count(index)} / ${count(total)}`}
          name={name}
        />
        <PreviewCanvas
          preview={preview}
          onError={fail}
          className="min-h-0 flex-1"
        />
      </div>
    </DeckFrame>
  );
};
