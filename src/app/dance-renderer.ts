import { generateText } from 'ai'
import sharp from 'sharp'

export const models = { fast: 'google/gemini-nano-banana-2.1', slow: 'google/gemini-3-pro-image' } as const
export type DanceSpeed = keyof typeof models

export const moves = {
  disco: ['dip on the left foot, right hand at the hip', 'rise and point the right hand diagonally up', 'dip on the right foot, left hand at the hip', 'rise and point the left hand diagonally up'],
  robot: ['bend both elbows into right angles', 'extend the right forearm sideways', 'snap the forearm back and tilt the shoulders', 'extend the left forearm sideways'],
  hiphop: ['bounce low on the left foot', 'step right and swing the elbows across the chest', 'bounce low on the right foot', 'step left and swing the elbows back'],
  silly: ['lift the right knee and swing the left elbow', 'land in a springy crouch', 'lift the left knee and swing the right elbow', 'land and wind up for the first beat'],
} as const

export function danceErrorMessage(error: unknown) {
  return error instanceof Error && error.message.includes('pinned inference regions')
    ? 'This model is unavailable in the team’s AI Gateway region. A team owner can review Region Pinning in AI Gateway settings.'
    : 'Could not render this dance. Try again or choose another reference photo.'
}

export async function renderDance(base64: string, speed: DanceSpeed, style: keyof typeof moves = 'disco') {
  const original = await sharp(Buffer.from(base64, 'base64')).rotate().resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 92 }).toBuffer()
  const { data, info } = await sharp(original).resize({ width: 768, height: 768, fit: 'inside' }).jpeg().toBuffer({ resolveWithObject: true })
  const positions = [[0, 0], [1, 0], [0, 1], [1, 1]] as const
  const template = await sharp({ create: { width: info.width * 2, height: info.height * 2, channels: 3, background: 'white' } }).composite(positions.map(([x, y]) => ({ input: data, left: x * info.width, top: y * info.height }))).jpeg({ quality: 92 }).toBuffer()
  const text = `Edit image 2, the four-panel template. Image 1 is the identity and scenery reference. Return one edge-to-edge 2 by 2 contact sheet, four equal panels in reading order, no gutters, borders, lettering or panel numbers. Each panel is a frame of the same continuous dance filmed from a locked tripod. Preserve every background feature in the same position, original lighting, shadows, color or monochrome treatment, crop, subject scale and lens. Edit only the dancer's pose and immediately uncovered pixels. Keep the original face, expression, hair, hat, clothing patterns, proportions and accessories recognizable in all four frames. Feet stay near the same mark, face towards camera. Beats in reading order: ${moves[style].join('; ')}. Return only the finished sheet.`
  const model = models[speed]
  const sheet = (await generateText({ model, messages: [{ role: 'user', content: [{ type: 'file', mediaType: 'image/jpeg', data: original }, { type: 'file', mediaType: 'image/jpeg', data: template }, { type: 'text', text }] }] })).files.find(file => file.mediaType.startsWith('image/'))?.uint8Array
  if (!sheet) throw new Error('No dance sheet returned')
  const { width, height } = await sharp(sheet).metadata()
  const tileWidth = Math.floor(width / 2)
  const tileHeight = Math.floor(height / 2)
  return Promise.all(positions.map(async ([x, y]) => {
    const tile = await sharp(sheet).extract({ left: x * tileWidth, top: y * tileHeight, width: tileWidth, height: tileHeight }).jpeg({ quality: 90 }).toBuffer()
    return tile.toString('base64')
  }))
}
