import React from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { start } from "workflow/api";
import { debug } from "./debug";
import { makeThemDanceWorkflow } from "./workflow";

export default async function Page() {
  return <Main />;
}

export async function Main({
  image,
  runId,
}: {
  image?: string;
  runId?: string;
}) {
  debug("Rendering Main with runId:", runId);

  return (
    <>
      {/* <React.Suspense name="StartButton">
        <StartButton image={image} runId={runId} />
      </React.Suspense> */}
      <div>
        <span>Workflow Run ID:</span>
        {runId ?? <span className="text-muted-foreground">Not running</span>}
      </div>
    </>
  );
}

// function StartButton({ image, runId }: { image?: string; runId?: string }) {
//   const inert = !runId && !image;
//   return (
//     <form
//       action={async () => {
//         "use server";
//         debug("Starting workflow action");
//         const run = await start(makeThemDanceWorkflow);
//         const runId = run.runId;
//         redirect(`/workflow/${runId}`);
//       }}
//       className="w-full"
//       inert={inert}
//     >
//       <button
//         className="w-full cursor-pointer rounded-xl py-4 outline outline-muted-foreground inert:opacity-30"
//         type="submit"
//       >
//         Make them dance
//       </button>
//     </form>
//   );
// }
