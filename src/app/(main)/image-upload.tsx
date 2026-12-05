import Image from "next/image";
import { connection } from "next/server";
import BlankImage from "./blank-image.png";
import { getImageUrlFromRunId } from "./get-image-url-from-run-id";

export async function ImageUpload(props: {
  params?: Promise<{ runId?: string }>;
}) {
  await connection();

  const params = await props.params;

  const imageUrl = await getImageUrlFromRunId({ runId: params?.runId });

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
