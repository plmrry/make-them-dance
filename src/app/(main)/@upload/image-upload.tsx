import { BlobNotFoundError, head } from "@vercel/blob";
import Image from "next/image";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getDanceMediaUrl, isPrivateBlobUrl } from "../dance-media-url";
import { getPrivateBlobOptions } from "../private-blob";
import BlankImage from "./blank-image.png";
import { getRunAttributes } from "./get-run-attributes";

export async function ImageUpload(props: {
  params?: Promise<{ runId?: string }>;
}) {
  await connection();

  const params = await props.params;

  const attributes = await getRunAttributes({ runId: params?.runId });
  if (params?.runId && !attributes) redirect("/");

  const imageUrl = attributes?.imageUrl;
  const image = imageUrl
    ? await head(
        imageUrl,
        isPrivateBlobUrl(imageUrl) ? await getPrivateBlobOptions() : undefined,
      ).catch((error: unknown) => {
        if (error instanceof BlobNotFoundError) return undefined;
        throw error;
      })
    : undefined;

  return (
    <Image
      alt="Image of person who we will make dance."
      className="size-[90%] rounded-md object-cover [grid-area:upload]"
      fill
      loading="eager"
      src={image ? getDanceMediaUrl(image.url) : BlankImage}
      unoptimized
    />
  );
}
export type ImageUpload = typeof ImageUpload;
