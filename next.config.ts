import type { NextConfig } from "next";
import { withWorkflow } from "workflow/next";

if (!process.env.VERCEL_DEPLOYMENT_ID) {
  process.env.WORKFLOW_TARGET_WORLD ??= "local";
  if (process.env.WORKFLOW_TARGET_WORLD === "local") {
    process.env.WORKFLOW_LOCAL_DATA_DIR ??= ".workflow-data";
  }
}

async function configureNext() {
  const nextConfig: NextConfig = {
    cacheComponents: true,
    experimental: {
      serverActions: { bodySizeLimit: "4mb" },
    },
    partialPrefetching: true,
    typescript: {
      ignoreBuildErrors: true,
    },
  };
  return nextConfig;
}

export default withWorkflow(configureNext);
