"use client";

import { Film } from "lucide-react";
import Image from "next/image";
import React from "react";

export function AdminPastRunPreview(props: { url?: string }) {
  const [failed, setFailed] = React.useState(false);
  const hasPreview = Boolean(props.url && !failed);

  return (
    <span
      aria-hidden="true"
      className="grid size-10 place-items-center overflow-hidden rounded-md border border-muted-foreground/30 bg-muted text-muted-foreground"
    >
      <Film className={hasPreview ? "size-4 motion-safe:hidden" : "size-4"} />
      {props.url && !failed && (
        <Image
          alt=""
          className="size-full object-cover motion-reduce:hidden"
          height={40}
          onError={() => setFailed(true)}
          src={props.url}
          unoptimized
          width={40}
        />
      )}
    </span>
  );
}
export type AdminPastRunPreview = typeof AdminPastRunPreview;
