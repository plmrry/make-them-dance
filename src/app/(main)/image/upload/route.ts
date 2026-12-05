import type { HandleUploadPresignedBody } from "@vercel/blob/client";
import type { NextRequest } from "next/server";
import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned } from "@vercel/blob/client";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as HandleUploadPresignedBody;
    const result = await handleUploadPresigned({
      body,
      getSignedToken: async (pathname) => ({
        token: await issueSignedToken({ operations: ["put"], pathname }),
        urlOptions: {
          addRandomSuffix: true,
          allowedContentTypes: ["image/*"],
          allowOverwrite: true,
          cacheControlMaxAge: 1,
        },
      }),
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
