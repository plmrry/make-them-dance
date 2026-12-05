import Image from "next/image";
import { connection } from "next/server";
import BlankImage from "./blank-image.png";
import { getRunAttributes } from "./get-run-attributes";

export async function ImageUpload(props: {
  params?: Promise<{ runId?: string }>;
}) {
  await connection();

  const params = await props.params;

  const attributes = await getRunAttributes({ runId: params?.runId });

  const imageUrl = attributes?.imageUrl;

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
