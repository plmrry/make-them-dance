import type { WorkflowRun } from "workflow/api";
import { io } from "next/cache";
import React from "react";
import { getRun } from "workflow/api";
import { getWorld } from "workflow/runtime";
import { makeThemDanceWorkflow } from "./workflow";

const { workflowId } = makeThemDanceWorkflow as {
  workflowId: string;
} & typeof makeThemDanceWorkflow;

async function getGifUrl(runId: string) {
  const result = await getRun(runId).returnValue;
  if (
    typeof result === "object" &&
    result !== null &&
    "gif" in result &&
    typeof result.gif === "string"
  )
    return result.gif;
}

async function listWorkflowRuns(now: number) {
  const world = await getWorld();
  const workflowHistory: {
    createdAt: Date;
    dataDeleted: boolean;
    gifUrl?: string;
    runId: string;
    status: WorkflowRun["status"];
  }[] = [];
  let cursor: string | undefined;

  do {
    const page = await world.runs.list({
      pagination: { cursor, limit: 100, sortOrder: "desc" },
      resolveData: "all",
      workflowName: workflowId,
    });
    const runs = page.data.map((run) => ({
      dataDeleted:
        run.expiredAt !== undefined && run.expiredAt.getTime() <= now,
      run,
    }));
    const promises = Promise.allSettled(
      runs.map(async ({ dataDeleted, run }) => {
        if (run.status === "completed" && run.output != null && !dataDeleted)
          return getGifUrl(run.runId);
      }),
    );
    for (const [index, result] of (await promises).entries()) {
      const {
        dataDeleted,
        run: { createdAt, runId, status },
      } = runs[index];
      workflowHistory.push({
        createdAt,
        dataDeleted,
        gifUrl: result.status === "fulfilled" ? result.value : undefined,
        runId,
        status,
      });
    }
    cursor = page.hasMore ? (page.cursor ?? undefined) : undefined;
  } while (cursor);

  return workflowHistory;
}

export const getPreviousRuns = React.cache(async function getPreviousRuns() {
  await io();
  const now = Date.now();
  const history = await listWorkflowRuns(now).catch((error) => {
    console.error("Could not list workflow runs", error);
    return null;
  });

  return { history, now };
});
export type getPreviousRuns = typeof getPreviousRuns;
