import type { NextRequest } from "next/server";
import { metric } from "@vercel/functions";

const buttons = new Set([
  "admin_close",
  "admin_login",
  "admin_open",
  "admin_open_gallery_run",
  "admin_open_past_run",
  "consent_accept",
  "consent_decline",
  "delete_data",
  "delete_data_confirm",
  "gallery_close",
  "gallery_open",
  "gallery_submission_approve",
  "gallery_submission_reject",
  "logs_close",
  "logs_open",
  "output_download_gif",
  "output_download_mp4",
  "output_download_webm",
  "output_open_gif",
  "output_open_mp4",
  "output_open_webm",
  "privacy_policy_close",
  "privacy_policy_open",
  "start_over",
  "submit_to_gallery",
  "submit_to_gallery_confirm",
  "terms_of_use_close",
  "terms_of_use_open",
]);

export function POST(request: NextRequest) {
  const button = request.nextUrl.searchParams.get("button");
  if (!button || !buttons.has(button)) {
    return new Response(null, { status: 400 });
  }

  metric("button.clicked", 1, { button });
  return new Response(null, { status: 204 });
}
export type POST = typeof POST;
