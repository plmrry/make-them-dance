'use server'

import { generateText } from 'ai'

const DANCE_POSES = [
  'person doing a disco point pose with the right arm extended high up',
  'person with both arms pointing diagonally in an energetic disco stance',
  'person mid dance move with one knee bent and both arms swung to the side',
  'person leaning back with one arm pointing to the sky in a triumphant pose',
]

const MODELS = {
  fast: 'google/gemini-3.1-flash-lite-image',
  slow: 'google/gemini-3-pro-image',
} as const

export type DanceSpeed = keyof typeof MODELS

export type DanceResult = {
  speed: DanceSpeed
  model: string
  frames: string[]
  error?: string
}

export async function generateDanceFrames(
  imageBase64: string,
  speed: DanceSpeed,
): Promise<DanceResult> {
  const model = MODELS[speed]

  if (!imageBase64) {
    return { speed, model, frames: [], error: 'No image provided' }
  }

  const results = await Promise.all(
    DANCE_POSES.map(async (pose) => {
      try {
        const result = await generateText({
          model,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'image', image: `data:image/jpeg;base64,${imageBase64}` },
                {
                  type: 'text',
                  text: `Look at the person in this image. Generate a new image of the exact same person in this dance pose: "${pose}". Keep their face, hair, clothing, and appearance identical. Only change their body position to match the pose. Use a simple dark studio background. Make it energetic and fun.`,
                },
              ],
            },
          ],
        })

        const file = result.files?.find(
          (f) => f.mediaType?.startsWith('image/') && f.base64,
        )

        return file ? `data:${file.mediaType};base64,${file.base64}` : null
      } catch (error) {
        console.error(`[v0] ${speed} frame error:`, error)
        return null
      }
    }),
  )

  const frames = results.filter((f): f is string => f !== null)

  return {
    speed,
    model,
    frames,
    error:
      frames.length === 0
        ? 'The model did not return any images for this photo. Try a clearer full-body photo.'
        : undefined,
  }
}
