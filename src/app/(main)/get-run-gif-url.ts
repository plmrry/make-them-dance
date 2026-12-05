import { getRun } from "workflow/api";

export async function getRunGifUrl(runId: string) {
  const result = await getRun(runId).returnValue;
  if (
    typeof result === "object" &&
    result !== null &&
    "gif" in result &&
    typeof result.gif === "string"
  )
    return result.gif;
}
export type getRunGifUrl = typeof getRunGifUrl;
