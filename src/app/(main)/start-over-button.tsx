"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import React from "react";

export function StartOverButton() {
  return (
    <React.Suspense name="StartOverButton">
      <Link
        className="block w-full rounded-xl py-4 text-center outline outline-muted-foreground not-inert:cursor-pointer inert:opacity-30"
        href="/"
        inert={!useParams().runId}
      >
        Start over
      </Link>
    </React.Suspense>
  );
}
export type StartOverButton = typeof StartOverButton;
