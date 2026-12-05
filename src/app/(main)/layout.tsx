import Link from "next/link";
import React from "react";

export default function DanceLayout(props: LayoutProps<"/">) {
  return (
    <>
      <main className="@container mx-auto my-20 grid w-[min(90dvw,40rem)] items-center justify-center justify-items-center gap-y-10 justify-self-center">
        <Link
          className="text-center text-9xl underline decoration-white/0 transition-colors hover:decoration-white hover:decoration-dotted"
          href="/"
        >
          Make Them Dance
        </Link>
        <React.Suspense name="Upload">{props.upload}</React.Suspense>
        <React.Suspense name="WorkflowLogs">{props.logs}</React.Suspense>
        <React.Suspense name="Output">{props.output}</React.Suspense>
        {props.children}
        <div className="grid w-full justify-items-center gap-y-10 rounded-xl bg-amber-800/50 p-6">
          <React.Suspense name="Admin">{props.admin}</React.Suspense>
        </div>
      </main>
      <footer className="px-4 pbe-10 text-center text-sm text-muted-foreground">
        A stupid project by{" "}
        <a
          className="underline underline-offset-2"
          href="https://paulmurray.lol"
        >
          Paul Murray
        </a>
      </footer>
    </>
  );
}
