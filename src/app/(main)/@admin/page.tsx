import React from "react";
import { Admin } from "./admin";

export default async function AdminPage(props: {
  params?: Promise<{ runId?: string }>;
}) {
  return (
    <React.Suspense fallback={<Admin fallback />} name="Admin">
      {props.params ? (
        props.params.then((params) => <Admin runId={params.runId} />)
      ) : (
        <Admin />
      )}
    </React.Suspense>
  );
}
export type AdminPage = typeof AdminPage;
