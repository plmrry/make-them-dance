export const models = {
  fast: "google/gemini-3.1-flash-lite-image",
  slow: "google/gemini-3-pro-image",
};
export type models = typeof models;

export type DanceSpeed = keyof models;
