import { defineHook } from "workflow";

export function getContinueHookToken({ etag }: { etag: string }) {
  return `dance-image-${etag}`;
}

export const continueHook = defineHook<{
  continue: boolean;
}>();
