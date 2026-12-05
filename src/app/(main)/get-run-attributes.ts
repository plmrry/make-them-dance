import { connection } from "next/server";
import { getWorld } from "workflow/runtime";

export async function getRunAttributes(props: { runId?: string }) {
  await connection();
  const world = await getWorld();
  const run = props.runId
    ? await world.runs.get(props.runId, { resolveData: "none" })
    : undefined;
  return run?.attributes;
}
export type GetRunAttributes = typeof getRunAttributes;
