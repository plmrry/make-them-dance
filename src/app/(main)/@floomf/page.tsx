import React from "react";
// import { Admin } from "../admin";

export default async function Page() {
  // const paramsPromise = props.params;
  return (
    <React.Suspense name="AdminWhat">
      <div>what</div>
      {/* <Admin fallback /> */}
      {/* {paramsPromise.then((params: { runId?: string }) => {
        return <Admin runId={params?.runId} />;
      })} */}
    </React.Suspense>
  );
}
export type Page = typeof Page;
