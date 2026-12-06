import { metric } from "@vercel/functions";

export function POST() {
  metric("image_upload.clicked", 1);
  metric("button.clicked", 1, { button: "image_upload" });
  return new Response(null, { status: 204 });
}
export type POST = typeof POST;
