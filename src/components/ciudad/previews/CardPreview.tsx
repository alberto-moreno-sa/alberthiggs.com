import { useCallback, useState } from "react";
import { PreviewCanvas } from "./PreviewCanvas";
import type { Preview } from "./scene";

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
