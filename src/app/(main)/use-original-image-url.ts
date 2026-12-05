"use client";

import React from "react";

function createOriginalImageSource(runId?: string) {
  let url: string | undefined;

  return {
    getSnapshot: () => url,
    subscribe: (onChange: () => void) => {
      if (!runId) return () => {};

      const events = new EventSource(
        `/run/${encodeURIComponent(runId)}/original-image`,
      );
      events.addEventListener("message", (event: MessageEvent<string>) => {
        url = JSON.parse(event.data);
        events.close();
        onChange();
      });
      events.addEventListener("done", () => events.close());

      return () => events.close();
    },
  };
}

export function useOriginalImageUrl(runId?: string) {
  const source = React.useMemo(() => createOriginalImageSource(runId), [runId]);
  return React.useSyncExternalStore(
    source.subscribe,
    source.getSnapshot,
    () => undefined,
  );
}
export type useOriginalImageUrl = typeof useOriginalImageUrl;
