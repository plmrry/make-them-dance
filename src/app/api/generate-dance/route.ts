import type { NextRequest } from "next/server";
import {
  danceErrorMessage,
  moves,
  planDance,
  renderDance,
} from "#/app/dance-renderer";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const style = body?.danceStyle || "disco";
  if (
    typeof body?.imageBase64 !== "string" ||
    !body.imageBase64 ||
    !Object.hasOwn(moves, style)
  ) {
    return Response.json(
      { error: "Provide a reference image and a supported dance style." },
      { status: 400 },
    );
  }
  const danceStyle = style as keyof typeof moves;
  try {
    const poses = planDance(danceStyle);
    const frames = await renderDance(body.imageBase64, "fast", poses);
    return Response.json({
      frames,
      poses,
      message: `Generated ${frames.length} dance frames!`,
    });
  } catch (error) {
    return Response.json({ error: danceErrorMessage(error) }, { status: 502 });
  }
}
