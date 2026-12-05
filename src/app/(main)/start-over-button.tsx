"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

export function StartOverButton() {
  const params = useParams();
  return (
    <Link
      className="block w-full rounded-xl py-4 text-center outline outline-muted-foreground not-inert:cursor-pointer inert:opacity-30"
      href="/"
      inert={!params.runId}
    >
      Start over
    </Link>
  );
}
export type StartOverButton = typeof StartOverButton;
