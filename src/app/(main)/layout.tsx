import React from "react";
import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { start } from "workflow/api";
import { ImageUpload } from "./image-upload";
import { makeThemDanceWorkflow } from "./workflow";

export default function DanceLayout(props: LayoutProps<"/">) {
  return (
    <main className="@container mx-auto my-20 grid w-[min(90dvw,40rem)] items-center justify-center justify-items-center gap-y-10 justify-self-center">
      <Link href="/">
        <header className="text-center text-9xl">Make Them Dance</header>
      </Link>
      <Form
        action={async (formData) => {
          "use server";
          console.log("server action", formData);
        }}
        className="space-y-8"
      >
        <ImageUpload />
        <button
          className="w-full cursor-pointer rounded-xl py-4 opacity-30 outline outline-muted-foreground in-valid:opacity-100"
          type="submit"
        >
          Make them dance
        </button>
      </Form>
      {/* <Form
        action={async (formData: FormData) => {
          "use server";
          const file = formData.get("image") as File;
          if (file) {
            const arrayBuffer = await file.arrayBuffer();
            const run = await start(makeThemDanceWorkflow, [arrayBuffer]);
            redirect(`/runs/${run.runId}`);
          }
        }}
        className="space-y-8"
      >
        <React.Suspense name="ImageUpload">
          <ImageUpload />
        </React.Suspense>
        <button
          className="w-full cursor-pointer rounded-xl py-4 outline outline-muted-foreground inert:opacity-30"
          type="submit"
        >
          Make them dance
        </button>
      </Form> */}
      {props.children}
    </main>
  );
}
