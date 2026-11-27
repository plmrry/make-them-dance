import { streamText } from "ai";
import * as d3 from "d3";
import { imageSize } from "image-size";
import type { DanceSpeed } from "./models";
import { models, reasoning } from "./models";

const moves = {
  disco: [
    "dip on the left foot, right hand at the hip",
    "rise and point the right hand diagonally up",
    "dip on the right foot, left hand at the hip",
    "rise and point the left hand diagonally up",
  ],
  hiphop: [
    "bounce low on the left foot",
    "step right and swing the elbows across the chest",
    "bounce low on the right foot",
    "step left and swing the elbows back",
  ],
  house: [
    "sink the chest and bend both knees",
    "roll the chest up while stepping left",
    "cross the right foot behind and reach forward",
    "uncross with a light hop and open both arms",
  ],
  robot: [
    "bend both elbows into right angles",
    "extend the right forearm sideways",
    "snap the forearm back and tilt the shoulders",
    "extend the left forearm sideways",
  ],
  shuffle: [
    "swivel both heels out with bent knees",
    "slide the left foot back as the right knee lifts",
    "switch feet and pump the opposite elbow",
    "tap the toe forward and open the shoulders",
  ],
  silly: [
    "lift the right knee and swing the left elbow",
    "land in a springy crouch",
    "lift the left knee and swing the right elbow",
    "land and wind up for the first beat",
  ],
  spin: [
    "pivot on one foot to face right in profile, arms rounding inward",
    "continue the spin until the back faces the camera",
    "keep rotating in the same direction to face left in profile",
    "complete the full turn facing front and open both arms to stop",
  ],
  splits: [
    "step into a wide stance and bend the knees",
    "slide both heels outward, lowering the hips with hands braced on the floor",
    "hold a full side split with both legs straight to either side and torso upright",
    "press the hands down and draw both feet inward to a low crouch",
  ],
  swing: [
    "rock back on one heel with arms low",
    "rebound onto the front foot with elbows wide",
    "kick left across the body",
    "draw the foot in and sweep both hands right",
  ],
  twirl: [
    "wind both arms across the waist",
    "pivot a quarter turn and lift one arm",
    "unwind to face front with arms outstretched",
    "settle into a side lunge and lower the arms",
  ],
} as const;

export function planDance() {
  const allMoves = Object.keys(moves) as (keyof typeof moves)[];
  const phrases = d3.shuffler(d3.randomLcg())(allMoves);
  return phrases.slice(0, 4).flatMap((phrase) => [...moves[phrase]]);
}

export async function renderDanceFrame(
  base64: string,
  speed: DanceSpeed,
  pose: string,
  writeLog: (line: string) => Promise<void>,
) {
  const original = Buffer.from(base64, "base64");
  const { height, width } = imageSize(original);
  const maxInputPixels = 268_402_689;
  if (width < 1 || height < 1 || width * height > maxInputPixels) {
    throw new Error("Image dimensions are out of range");
  }
  const result = streamText({
    instructions: [
      "Keep the entire dancer in view, with room around their head, hands, and feet.",
      "Preserve the dancer’s appearance, camera angle, background, and lighting. Extend the scene if the photo is tightly cropped.",
      "Return one edited image.",
    ].join(" "),
    model: models[speed],
    onLanguageModelCallEnd({ callId, finishReason, modelId, performance }) {
      return writeLog(
        `onLanguageModelCallEnd ${modelId} (${callId}) · ${finishReason} · ${Math.round(performance.responseTimeMs)} ms`,
      );
    },
    onLanguageModelCallStart({ callId, modelId, provider }) {
      return writeLog(
        `onLanguageModelCallStart ${provider} ${modelId} (${callId})`,
      );
    },
    prompt: [
      {
        content: [
          { data: original, mediaType: "image", type: "file" },
          {
            text: `Edit the photo to show this dance pose: ${pose}.`,
            type: "text",
          },
        ],
        role: "user",
      },
    ],
    providerOptions: {
      gateway: {
        sort: "ttft",
      },
    },
    reasoning: reasoning[speed],
  });
  let streamError: Error | undefined;
  for await (const part of result.fullStream) {
    let detail: string | undefined;
    switch (part.type) {
      case "abort":
        streamError = new Error(part.reason ?? "Model stream aborted");
        detail = streamError.message;
        break;
      case "error":
        streamError =
          part.error instanceof Error
            ? part.error
            : new Error(String(part.error));
        detail = streamError.message;
        break;
      case "file":
      case "reasoning-file":
        detail = part.file.mediaType;
        break;
      case "finish":
      case "finish-step":
        detail = part.finishReason;
        break;
      case "reasoning-delta":
      case "text-delta":
        detail = part.text;
        break;
    }
    await writeLog(detail === undefined ? part.type : `${part.type} ${detail}`);
  }
  if (streamError) throw streamError;

  const files = await result.files;
  const image = files.find((file) => file.mediaType.startsWith("image/"));
  if (!image) throw new Error("No dance frame returned");
  return { base64: image.base64, mediaType: image.mediaType };
}
