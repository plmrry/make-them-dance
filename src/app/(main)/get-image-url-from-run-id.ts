import { connection } from "next/server";
import { getRunAttributes } from "./get-run-attributes";

export async function getImageUrlFromRunId(props: { runId?: string }) {
  await connection();
  const attributes = await getRunAttributes(props);
  const imageUrl = attributes?.imageUrl;
  return imageUrl;
}
export type GetImageUrlFromRunId = typeof getImageUrlFromRunId;
