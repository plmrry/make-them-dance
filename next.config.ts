import type { NextConfig } from "next";
import { withWorkflow } from "workflow/next";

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
