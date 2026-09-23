import { GIFEncoder, quantize, applyPalette } from 'gifenc'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to decode image'))
    img.src = src
  })
}

export async function prepareImage(dataUrl: string, maxDim = 768): Promise<string> {
  const img = await loadImage(dataUrl)
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
  const width = Math.round(img.width * scale)
  const height = Math.round(img.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0, width, height)

  return canvas.toDataURL('image/jpeg', 0.9).split(',')[1]
}

export async function framesToGifUrl(
  frames: string[],
  size = 400,
  delay = 220,
): Promise<string> {
  const gif = GIFEncoder()
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  for (const src of frames) {
    const img = await loadImage(src)
    ctx.fillStyle = '#141414'
    ctx.fillRect(0, 0, size, size)

    const scale = Math.min(size / img.width, size / img.height)
    const w = img.width * scale
    const h = img.height * scale
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h)

    const { data } = ctx.getImageData(0, 0, size, size)
    const palette = quantize(data, 256)
    const index = applyPalette(data, palette)
    gif.writeFrame(index, size, size, { palette, delay })
  }

  gif.finish()
  const blob = new Blob([gif.bytesView()], { type: 'image/gif' })
  return URL.createObjectURL(blob)
}
