import { createGateway, generateText } from "ai";
import * as d3 from "d3";
import sharp from "sharp";

const usGateway = createGateway({
  baseURL: "https://us.ai-gateway.vercel.sh/v4/ai",
});

export const models = {
  fast: "google/gemini-3.1-flash-lite-image",
  slow: "google/gemini-3-pro-image",
} as const;
export type DanceSpeed = keyof typeof models;

export const moves = {
  disco: [
    "dip on the left foot, right hand at the hip",
    "rise and point the right hand diagonally up",
    "dip on the right foot, left hand at the hip",
    "rise and point the left hand diagonally up",
  ],
  robot: [
    "bend both elbows into right angles",
    "extend the right forearm sideways",
    "snap the forearm back and tilt the shoulders",
    "extend the left forearm sideways",
  ],
  hiphop: [
    "bounce low on the left foot",
    "step right and swing the elbows across the chest",
    "bounce low on the right foot",
    "step left and swing the elbows back",
  ],
  silly: [
    "lift the right knee and swing the left elbow",
    "land in a springy crouch",
    "lift the left knee and swing the right elbow",
    "land and wind up for the first beat",
  ],
  shuffle: [
    "swivel both heels out with bent knees",
    "slide the left foot back as the right knee lifts",
    "switch feet and pump the opposite elbow",
    "tap the toe forward and open the shoulders",
  ],
  swing: [
    "rock back on one heel with arms low",
    "rebound onto the front foot with elbows wide",
    "kick left across the body",
    "draw the foot in and sweep both hands right",
  ],
  house: [
    "sink the chest and bend both knees",
    "roll the chest up while stepping left",
    "cross the right foot behind and reach forward",
    "uncross with a light hop and open both arms",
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
  twirl: [
    "wind both arms across the waist",
    "pivot a quarter turn and lift one arm",
    "unwind to face front with arms outstretched",
    "settle into a side lunge and lower the arms",
  ],
} as const;

type DanceStyle = keyof typeof moves;

export function planDance(style?: DanceStyle) {
  const remaining = (Object.keys(moves) as DanceStyle[]).filter(
    (key) => key !== style,
  );
  const phrases = d3.shuffler(d3.randomLcg())(remaining);
  if (style) phrases.unshift(style);
  return phrases.slice(0, 4).flatMap((phrase) => [...moves[phrase]]);
}

export function danceErrorMessage(error: unknown) {
  return error instanceof Error &&
    error.message.includes("pinned inference regions")
    ? "No US inference route is available for this model. The request was not routed to another region."
    : "Could not render this dance. Try again or choose another reference photo.";
}

export async function renderDance(
  base64: string,
  speed: DanceSpeed,
  poses = planDance(),
) {
  const original = await sharp(Buffer.from(base64, "base64"))
    .rotate()
    .resize({
      width: 1280,
      height: 1280,
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: 92 })
    .toBuffer();
  const { data, info } = await sharp(original)
    .resize({ width: 384, height: 384, fit: "inside" })
    .jpeg()
    .toBuffer({ resolveWithObject: true });
  const side = 4;
  const positions = poses.map((_, index) => [
    index % side,
    Math.floor(index / side),
  ]);
  const template = await sharp({
    create: {
      width: info.width * side,
      height: info.height * side,
      channels: 3,
      background: "white",
    },
  })
    .composite(
      positions.map(([x, y]) => ({
        input: data,
        left: x * info.width,
        top: y * info.height,
      })),
    )
    .jpeg({ quality: 92 })
    .toBuffer();
  const text = `Edit image 2, the sixteen-panel template. Image 1 is the identity and scenery reference. Return one edge-to-edge 4 by 4 contact sheet, sixteen equal panels in reading order, no gutters, borders, lettering or panel numbers. Each panel is a frame of the same continuous dance filmed from a locked tripod. Choose one wide shot that fits the tallest and widest poses in the sequence. In every panel, keep the dancer's entire body inside that panel, with visible space beyond the head, raised fingertips, extended limbs and feet, even during jumps and splits. If the reference is tightly cropped, extend the scene and complete the figure naturally rather than copying the crop. Use the same framing and subject scale for all sixteen panels; do not pan or zoom between beats. Keep the background fixed and preserve the original lighting, shadows and color or monochrome treatment. Keep the original face, expression, hair, hat, clothing patterns, proportions and accessories recognizable in every frame. Keep the dancer near the same mark. Show a distinct pose on each beat and let the final beat lead back into the first. One four-beat phrase per row, left to right: ${poses.map((pose, index) => `${index + 1}: ${pose}`).join("; ")}. Return only the finished sheet.`;
  const model = models[speed];
  const sheet = (
    await generateText({
      model: usGateway(model),
      providerOptions: {
        gateway: { inferenceRegion: { scope: "zone", geoRegion: "us" } },
      },
      messages: [
        {
          role: "user",
          content: [
            { type: "file", mediaType: "image/jpeg", data: original },
            { type: "file", mediaType: "image/jpeg", data: template },
            { type: "text", text },
          ],
        },
      ],
    })
  ).files.find((file) => file.mediaType.startsWith("image/"))?.uint8Array;
  if (!sheet) throw new Error("No dance sheet returned");
  const { width, height } = await sharp(sheet).metadata();
  const tileWidth = Math.floor(width / side);
  const tileHeight = Math.floor(height / side);
  return Promise.all(
    positions.map(async ([x, y]) => {
      const tile = await sharp(sheet)
        .extract({
          left: x * tileWidth,
          top: y * tileHeight,
          width: tileWidth,
          height: tileHeight,
        })
        .jpeg({ quality: 90 })
        .toBuffer();
      return tile.toString("base64");
    }),
  );
}
