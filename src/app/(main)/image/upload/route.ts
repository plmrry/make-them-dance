import type { HandleUploadBody } from "@vercel/blob/client";
import type { NextRequest } from "next/server";
import { handleUpload } from "@vercel/blob/client";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      body,
      onBeforeGenerateToken: async () => ({
        addRandomSuffix: true,
        allowedContentTypes: ["image/*"],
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
