import React from "react";
import { Admin } from "./admin";
import { Consent } from "./consent";
import { DanceResults } from "./dance-results";
import { WorkflowLogs } from "./workflow-logs";

export default async function Page(props: PageProps<"/" | "/run/[runId]">) {
  const paramsPromise = props.params;
  return (
    <>
      <React.Suspense name="Consent">
        {paramsPromise.then((params: { runId?: string }) => (
          <Consent runId={params.runId} />
        ))}
      </React.Suspense>
      <div className="grid w-full justify-items-center gap-y-10 inert:opacity-50">
        <React.Suspense name="Main">
          {paramsPromise.then((params: { runId?: string }) => (
            <>
              <div className="grid w-full grid-cols-1 gap-4">
                <h2 className="text-center text-3xl font-semibold">Logs</h2>
                <WorkflowLogs runId={params.runId} />
              </div>
              <DanceResults runId={params.runId} />
            </>
          ))}
        </React.Suspense>
      </div>
      <React.Suspense fallback={<Admin fallback />} name="Admin">
        {paramsPromise.then((params: { runId?: string }) => {
          return <Admin runId={params?.runId} />;
        })}
      </React.Suspense>
    </>
  );
}
export type Page = typeof Page;
