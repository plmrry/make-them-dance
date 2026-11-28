import debug from "./debug";

export async function makeThemDanceWorkflow(imageUrl: string) {
  "use workflow";
  await logStep(imageUrl);
}

async function logStep(imageUrl: string) {
  "use step";
  debug("Starting makeThemDanceWorkflow with image URL:", imageUrl);
}
