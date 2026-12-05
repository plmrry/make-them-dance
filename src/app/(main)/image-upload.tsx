import Image from "next/image";
import { connection } from "next/server";
import { getWorld } from "workflow/runtime";
import BlankImage from "./blank-image.png";

export async function ImageUpload(props: {
  params?: Promise<{ etag?: string; runId?: string }>;
}) {
  await connection();

  const params = await props.params;

  const world = await getWorld();

  const run = params?.runId
    ? await world.runs.get(params.runId, { resolveData: "none" })
    : undefined;

  const imageUrl = run?.attributes?.imageUrl;

  return (
    <Image
      alt="Image of person who we will make dance."
      className="size-[90%] rounded-md object-cover [grid-area:upload]"
      fill
      loading="eager"
      src={imageUrl ?? BlankImage}
      unoptimized
    />
  );
}
export type ImageUpload = typeof ImageUpload;
