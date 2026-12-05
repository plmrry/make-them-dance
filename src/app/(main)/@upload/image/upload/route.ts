import type { HandleUploadPresignedBody } from "@vercel/blob/client";
import type { NextRequest } from "next/server";
import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned } from "@vercel/blob/client";
import { getRunOwnerHash } from "../../../run-owner";
import { isImageUploadPath } from "../../image-upload-path";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as HandleUploadPresignedBody;
    const result = await handleUploadPresigned({
      body,
      getSignedToken: async (pathname) => {
        const ownerHash = await getRunOwnerHash();
        if (
          !ownerHash ||
          typeof pathname !== "string" ||
          !isImageUploadPath(pathname, ownerHash)
        )
          throw new Error("Invalid image upload.");

        return {
          token: await issueSignedToken({ operations: ["put"], pathname }),
          urlOptions: {
            addRandomSuffix: false,
            allowedContentTypes: ["image/*"],
            allowOverwrite: false,
            cacheControlMaxAge: 1,
          },
        };
      },
      request,
    });
    return Response.json(result);
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not prepare the upload.",
      },
      { status: 400 },
    );
  }
}
export type POST = typeof POST;
