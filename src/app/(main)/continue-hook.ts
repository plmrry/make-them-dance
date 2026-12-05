import { defineHook } from "workflow";

export function getContinueHookToken({ imageId }: { imageId: string }) {
  return `dance-image-${imageId}`;
}

export const continueHook = defineHook<{
  continue: boolean;
}>();
