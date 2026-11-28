import debug from "./debug";

export async function makeThemDanceWorkflow(imageArrayBuffer: ArrayBuffer) {
  "use workflow";
  await logStep(imageArrayBuffer);
}

async function logStep(imageArrayBuffer: ArrayBuffer) {
  "use step";
  debug(
    "Starting makeThemDanceWorkflow with image array buffer of byte length:",
    imageArrayBuffer.byteLength,
  );
}
