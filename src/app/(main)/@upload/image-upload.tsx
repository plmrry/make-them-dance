import Image from "next/image";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { WorkflowRunNotFoundError } from "workflow/errors";
import { getRunAttributes } from "../get-run-attributes";
import BlankImage from "./blank-image.png";

export async function ImageUpload(props: {
  params?: Promise<{ runId?: string }>;
}) {
  await connection();

  const params = await props.params;

  const attributes = await getRunAttributes({ runId: params?.runId }).catch(
    (error: unknown) => {
      if (WorkflowRunNotFoundError.is(error)) redirect("/");
      throw error;
    },
  );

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
