import Link from "next/link";
import { ImageUpload } from "./image-upload";

export default function DanceLayout(props: LayoutProps<"/">) {
  return (
    <main className="@container mx-auto my-20 grid w-[min(90dvw,40rem)] items-center justify-center justify-items-center gap-y-10 justify-self-center">
      <Link href="/">
        <header className="text-center text-9xl">Make Them Dance</header>
      </Link>
      <ImageUpload />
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
