import type { NextRequest } from "next/server";
import { readDanceJob, startDanceJob } from "#/app/dance-job";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (typeof body?.imageBase64 !== "string" || !body.imageBase64) {
    return Response.json(
      { error: "Provide a reference image." },
      { status: 400 },
    );
  }
  try {
    const job = await startDanceJob(body.imageBase64, "fast");
    return Response.json(job, {
      status: 202,
      headers: {
        "Cache-Control": "no-store",
        Location: `/api/generate-dance?runId=${encodeURIComponent(job.runId)}`,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Could not start this dance.";
    return Response.json({ error: message }, { status: 502 });
  }
}

export async function GET(req: NextRequest) {
  const runId = req.nextUrl.searchParams.get("runId");
  if (!runId)
    return Response.json({ error: "Provide a run ID." }, { status: 400 });
  const token = req.headers
    .get("Authorization")
    ?.match(/^Bearer ([a-f0-9]{64})$/i)?.[1];
  if (!token) {
    return Response.json(
      { error: "Provide the dance token." },
      { status: 401, headers: { "WWW-Authenticate": "Bearer" } },
    );
  }
  try {
    const result = await readDanceJob(runId, token);
    if (!result)
      return Response.json({ error: "Dance not found." }, { status: 404 });
    if (result.status !== "completed") {
      return Response.json(
        { status: result.status },
        {
          status: 202,
          headers: { "Cache-Control": "no-store", "Retry-After": "2" },
        },
      );
    }
    const { frames, poses } = result;
    const json = JSON.stringify({
      frames: frames.map(({ base64 }) => base64),
      frameMediaTypes: frames.map(({ mediaType }) => mediaType),
      poses,
      message: `Generated ${frames.length} dance frames!`,
    });
    const bytes = new TextEncoder().encode(json);
    const chunkSize = 64 * 1024;
    let offset = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        const end = Math.min(offset + chunkSize, bytes.length);
        controller.enqueue(bytes.subarray(offset, end));
        offset = end;
        if (offset === bytes.length) controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Could not render this dance. Try again or choose another reference photo.";
    return Response.json({ error: message }, { status: 502 });
  }
}
