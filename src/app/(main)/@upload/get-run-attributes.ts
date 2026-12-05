import { connection } from "next/server";
import { getVisibleDanceRun } from "../get-visible-dance-run";

export async function getRunAttributes(props: { runId?: string }) {
  await connection();
  const run = props.runId ? await getVisibleDanceRun(props.runId) : undefined;
  return run?.attributes;
}
export type getRunAttributes = typeof getRunAttributes;
