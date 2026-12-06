import fs from "node:fs/promises";
import path from "node:path";
import { Markdown } from "@comark/react";
import Link from "next/link";
import React from "react";
import { ButtonClickMetrics } from "./button-click-metrics";
import { PolicyDialog } from "./policy-dialog";

export default function DanceLayout(props: LayoutProps<"/">) {
  return (
    <>
      <ButtonClickMetrics />
      <main className="@container mx-auto my-20 grid w-[min(90dvw,40rem)] items-center justify-center justify-items-center gap-y-10 justify-self-center">
        <header className="grid justify-items-center gap-2 text-center">
          <Link
            className="text-7xl underline decoration-white/0 transition-colors hover:decoration-white hover:decoration-dotted"
            href="/"
          >
            Make Them Dance
          </Link>
          <p>Upload a photo of a person. Make them dance.</p>
        </header>
        <React.Suspense name="Upload">{props.upload}</React.Suspense>
        <React.Suspense name="WorkflowLogs">{props.logs}</React.Suspense>
        <React.Suspense name="Output">{props.output}</React.Suspense>
        {props.children}
        <React.Suspense name="Admin">{props.admin}</React.Suspense>
      </main>
      <footer className="px-4 pbe-10 text-center text-sm text-muted-foreground">
        A stupid project by{" "}
        <a
          className="underline underline-offset-2"
          href="https://paulmurray.lol"
        >
          Paul Murray
        </a>
        <nav
          aria-label="Site policies"
          className="mbs-2 flex flex-wrap justify-center gap-x-4 gap-y-1"
        >
          <PolicyLink filename="privacy-policy.md" title="Privacy Policy" />
          <PolicyLink filename="terms-of-use.md" title="Terms of Use" />
        </nav>
        <small className="mbs-2 block">© Paul Murray 2026</small>
      </footer>
    </>
  );
}
export type DanceLayout = typeof DanceLayout;

async function PolicyLink(props: {
  filename: "privacy-policy.md" | "terms-of-use.md";
  title: string;
}) {
  "use cache";

  const markdown = await fs.readFile(
    path.join(process.cwd(), "public", props.filename),
    "utf8",
  );
  return (
    <PolicyDialog href={`/${props.filename}`} title={props.title}>
      <Markdown>{markdown}</Markdown>
    </PolicyDialog>
  );
}
