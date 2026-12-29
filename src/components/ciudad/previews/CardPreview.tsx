import { useCallback, useState } from "react";
import { PreviewCanvas } from "./PreviewCanvas";
import type { Preview } from "./scene";

/**
 * Below `deck` there is no city to the right of the cards wide enough for the
 * frame (PreviewFrame), so each card opens with its own. On a phone it takes the
 * whole width of the card: every pixel counts there.
 */
export const CardPreview = ({ preview }: { preview: Preview }) => {
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  if (failed) return null;

  return (
    <div className="legacy-hidden mb-5 overflow-hidden border-accent/25 noscript:hidden max-sm:-mx-5 max-sm:-mt-5 max-sm:border-b sm:rounded-md sm:border deck:hidden">
      <PreviewCanvas
        preview={preview}
        onError={fail}
        className="aspect-[5/4] sm:aspect-[2/1]"
      />
    </div>
  );
};
