import Link from "next/link";
import { redirect } from "next/navigation";
import { start } from "workflow/api";
import { makeThemDanceWorkflow } from "./workflow";

export default function DanceLayout(props: LayoutProps<"/">) {
  return (
    <main className="@container mx-auto my-20 grid w-[min(90dvw,40rem)] gap-y-10 justify-self-center">
      <Link href="/">
        <header className="text-center text-9xl">Make Them Dance</header>
      </Link>
      <section className="space-y-4" data-demo-images>
        {/* <h2 className="text-center text-3xl">or choose a demo image</h2> */}
        {/* <DemoImages /> */}
      </section>
      <h2 className="text-center text-3xl">Upload an image</h2>
      <form
        action={async (formData: FormData) => {
          "use server";
          const file = formData.get("image") as File;
          if (file) {
            const arrayBuffer = await file.arrayBuffer();
            const run = await start(makeThemDanceWorkflow, [arrayBuffer]);
            redirect(`/runs/${run.runId}`);
          }
        }}
      >
        <input accept="image/*" name="image" required type="file" />
        <button
          className="mt-4 w-full rounded-xl bg-primary text-primary-foreground"
          type="submit"
        >
          Upload
        </button>
      </form>
      {/* <React.Suspense name="ImageUpload">
        <ImageUpload />
      </React.Suspense> */}
      {props.children}
    </main>
  );
}
