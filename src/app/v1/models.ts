export const models = {
  fast: "google/gemini-3.1-flash-lite-image",
  slow: "vmc/pauls-virtual-gemini-image-model",
} as const;
export type models = typeof models;

export const reasoning = {
  fast: "minimal",
  slow: "max",
} as const;
export type reasoning = typeof reasoning;

export type DanceSpeed = keyof models;
