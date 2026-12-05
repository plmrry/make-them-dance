import { connection } from "next/server";
import { getWorld } from "workflow/runtime";

export async function getImageUrlFromRunId(props: { runId?: string }) {
  await connection();

  const world = await getWorld();

  const run = props.runId
    ? await world.runs.get(props.runId, { resolveData: "none" })
    : undefined;

  const imageUrl = run?.attributes?.imageUrl;

  return imageUrl;
}
export type GetImageUrlFromRunId = typeof getImageUrlFromRunId;
