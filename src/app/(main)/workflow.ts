import { WorkflowAgent } from "@ai-sdk/workflow";
import { get } from "@vercel/blob";
import { getWorkflowMetadata, getWritable } from "workflow";
import { planDance } from "./dance-moves";
import debug from "./debug";

export type WorkflowLogEntry = { message: string; timestamp: string };

export async function makeThemDanceWorkflow(imageUrl: string) {
  "use workflow";
  try {
    await logStep("Workflow started.");
    const image = await fetchImageStep(imageUrl);
    await runAgentStep(image);
  } finally {
    await closeLogStep();
  }
}

async function logStep(message: string) {
  "use step";
  const { workflowStartedAt } = getWorkflowMetadata();
  const writer = getWritable<WorkflowLogEntry>({
    namespace: "logs",
  }).getWriter();
  try {
    await writeLog(writer, message, workflowStartedAt);
  } finally {
    writer.releaseLock();
  }
}

async function fetchImageStep(imageUrl: string) {
  "use step";
  const result = await get(imageUrl, { access: "public" });
  if (result?.statusCode !== 200) {
    throw new Error("Could not read the image from Blob.");
  }

  return {
    data: new Uint8Array(await new Response(result.stream).arrayBuffer()),
    mediaType: result.blob.contentType,
  };
}

async function runAgentStep(image: { data: Uint8Array; mediaType: string }) {
  "use step";
  const writer = getWritable<WorkflowLogEntry>({
    namespace: "logs",
  }).getWriter();
  const log = (message: string) => writeLog(writer, message);

  try {
    const agent = new WorkflowAgent({
      instructions: `You are taking the image of a person and turning it into that person doing a single dance move, as an image.
        Keep the entire dancer in view, with room around their head, hands, and feet.
        Preserve the dancer's appearance, camera angle, background, and lighting. Extend the scene if the photo is tightly cropped.
        Return one edited image.`,
      model: "google/gemini-3.1-flash-lite-image",
      onEnd({ steps }) {
        return log(`Completed in ${steps.length} steps`);
      },
      onStart({ messages }) {
        return log(`Agent started with ${messages.length} messages`);
      },
      onStepEnd({ finishReason }) {
        return log(`Step done: ${finishReason}`);
      },
      onStepStart({ stepNumber }) {
        return log(`Step ${stepNumber} starting`);
      },
      onToolExecutionEnd({ durationMs, success, toolCall }) {
        return log(
          `Tool finished: ${toolCall.toolName} (success: ${success}, duration: ${durationMs} ms)`,
        );
      },
      onToolExecutionStart({ toolCall }) {
        return log(`Calling tool: ${toolCall.toolName}`);
      },
      providerOptions: {
        google: { responseModalities: ["TEXT", "IMAGE"] },
      },
      reasoning: "low",
    });

    await agent.generate({
      messages: [
        {
          content: [
            { text: "Edit the photo.", type: "text" },
            { data: image.data, mediaType: image.mediaType, type: "file" },
          ],
          role: "user",
        },
      ],
    });
  } finally {
    writer.releaseLock();
  }
}

async function writeLog(
  writer: WritableStreamDefaultWriter<WorkflowLogEntry>,
  message: string,
  timestamp = new Date(),
) {
  debug(message);
  await writer.write({ message, timestamp: timestamp.toISOString() });
}

async function closeLogStep() {
  "use step";
  await getWritable<WorkflowLogEntry>({ namespace: "logs" }).close();
}
