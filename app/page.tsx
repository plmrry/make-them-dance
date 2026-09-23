'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { Upload, Sparkles, Loader2, PartyPopper } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

interface ProcessingState {
  status: 'idle' | 'uploading' | 'analyzing' | 'generating' | 'creating-gif' | 'done' | 'error'
  progress: number
  message: string
}

export default function DanceGIFPage() {
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [processing, setProcessing] = useState<ProcessingState>({
    status: 'idle',
    progress: 0,
    message: '',
  })
  const [generatedGif, setGeneratedGif] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const ffmpegRef = useRef<ReturnType<typeof import('@ffmpeg/ffmpeg').FFmpeg> | null>(null)
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false)

  // Load FFmpeg on mount
  useEffect(() => {
    const loadFFmpeg = async () => {
      try {
        const { FFmpeg } = await import('@ffmpeg/ffmpeg')
        const { toBlobURL } = await import('@ffmpeg/util')
        
        const ffmpeg = new FFmpeg()
        ffmpegRef.current = ffmpeg as ReturnType<typeof import('@ffmpeg/ffmpeg').FFmpeg>
        
        const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.10/dist/umd'
        
        await ffmpeg.load({
          coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
          wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
        })
        
        setFfmpegLoaded(true)
        console.log('[v0] FFmpeg loaded successfully')
      } catch (error) {
        console.error('[v0] Failed to load FFmpeg:', error)
      }
    }
    
    loadFFmpeg()
  }, [])

  const handleFileSelect = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file')
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      setUploadedImage(e.target?.result as string)
      setGeneratedGif(null)
      setProcessing({ status: 'idle', progress: 0, message: '' })
    }
    reader.readAsDataURL(file)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFileSelect(file)
  }, [handleFileSelect])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const normalizeFrameToPng = (imageSrc: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        const size = 400
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')!
        ctx.fillStyle = '#141414'
        ctx.fillRect(0, 0, size, size)

        const scale = Math.min(size / img.width, size / img.height)
        const w = img.width * scale
        const h = img.height * scale
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h)

        resolve(canvas.toDataURL('image/png'))
      }
      img.onerror = () => reject(new Error('Failed to decode dance frame'))
      img.src = imageSrc
    })
  }

  const createGifFromFrames = async (frames: string[]): Promise<string> => {
    if (!ffmpegRef.current || !ffmpegLoaded) {
      throw new Error('FFmpeg not loaded')
    }

    const ffmpeg = ffmpegRef.current
    const { fetchFile } = await import('@ffmpeg/util')

    // Frames from the AI can be JPEG and may vary in size. Re-encode each one
    // through a canvas so every file is a real, equally sized PNG that matches
    // its .png filename — otherwise FFmpeg's image2 demuxer rejects the bytes.
    for (let i = 0; i < frames.length; i++) {
      const frameData = frames[i].startsWith('data:')
        ? frames[i]
        : `data:image/png;base64,${frames[i]}`

      const pngDataUrl = await normalizeFrameToPng(frameData)

      await ffmpeg.writeFile(`frame${i.toString().padStart(3, '0')}.png`, await fetchFile(pngDataUrl))
    }

    // Create GIF with looping animation
    await ffmpeg.exec([
      '-framerate', '4',
      '-i', 'frame%03d.png',
      '-vf', 'scale=400:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=256[p];[s1][p]paletteuse=dither=bayer',
      '-loop', '0',
      'output.gif'
    ])

    // Read the output GIF
    const data = await ffmpeg.readFile('output.gif')
    const blob = new Blob([data], { type: 'image/gif' })
    
    // Clean up files
    for (let i = 0; i < frames.length; i++) {
      await ffmpeg.deleteFile(`frame${i.toString().padStart(3, '0')}.png`)
    }
    await ffmpeg.deleteFile('output.gif')

    return URL.createObjectURL(blob)
  }

  const generateDanceGif = async () => {
    if (!uploadedImage) return

    setProcessing({ status: 'uploading', progress: 10, message: 'Preparing your image...' })

    try {
      // Extract base64 data from data URL
      const base64Data = uploadedImage.split(',')[1]

      setProcessing({ status: 'analyzing', progress: 25, message: 'AI is studying your moves...' })

      // Call the API to generate dance frames
      const response = await fetch('/api/generate-dance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Data,
          danceStyle: 'disco',
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate dance')
      }

      setProcessing({ status: 'generating', progress: 60, message: 'Creating dance frames...' })

      // Check if we got frames back
      if (data.frames && data.frames.length > 0) {
        setProcessing({ status: 'creating-gif', progress: 80, message: 'Assembling your GIF...' })
        
        // Use FFmpeg to create the GIF
        const gifUrl = await createGifFromFrames(data.frames)
        setGeneratedGif(gifUrl)
        setProcessing({ status: 'done', progress: 100, message: 'Your dance is ready!' })
      } else {
        // Demo mode - create a simple animation from the original image
        setProcessing({ status: 'creating-gif', progress: 80, message: 'Creating demo animation...' })
        
        // Create demo frames by applying transformations to the original
        const demoFrames = await createDemoFrames(uploadedImage)
        const gifUrl = await createGifFromFrames(demoFrames)
        setGeneratedGif(gifUrl)
        setProcessing({ status: 'done', progress: 100, message: 'Demo dance ready! (AI frames unavailable)' })
      }

    } catch (error) {
      console.error('[v0] Error generating dance:', error)
      setProcessing({ 
        status: 'error', 
        progress: 0, 
        message: error instanceof Error ? error.message : 'Something went wrong!' 
      })
    }
  }

  // Create demo frames by applying CSS-like transformations
  const createDemoFrames = async (imageDataUrl: string): Promise<string[]> => {
    const frames: string[] = []
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    
    const img = new Image()
    img.crossOrigin = 'anonymous'
    
    await new Promise<void>((resolve) => {
      img.onload = () => resolve()
      img.src = imageDataUrl
    })

    canvas.width = 400
    canvas.height = 400
    
    const transforms = [
      { rotate: 0, scaleX: 1, scaleY: 1, translateX: 0, translateY: 0 },
      { rotate: 5, scaleX: 1.05, scaleY: 0.95, translateX: 10, translateY: -5 },
      { rotate: -5, scaleX: 0.95, scaleY: 1.05, translateX: -10, translateY: 5 },
      { rotate: 8, scaleX: 1.02, scaleY: 0.98, translateX: 15, translateY: -8 },
      { rotate: -8, scaleX: 0.98, scaleY: 1.02, translateX: -15, translateY: 8 },
      { rotate: 3, scaleX: 1, scaleY: 1, translateX: 5, translateY: -3 },
    ]

    for (const transform of transforms) {
      ctx.fillStyle = '#141414'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      
      ctx.save()
      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.rotate((transform.rotate * Math.PI) / 180)
      ctx.scale(transform.scaleX, transform.scaleY)
      ctx.translate(transform.translateX, transform.translateY)
      
      const scale = Math.min(350 / img.width, 350 / img.height)
      const w = img.width * scale
      const h = img.height * scale
      
      ctx.drawImage(img, -w / 2, -h / 2, w, h)
      ctx.restore()
      
      frames.push(canvas.toDataURL('image/png'))
    }

    return frames
  }



  const isGenerating =
    processing.status !== 'idle' &&
    processing.status !== 'error' &&
    processing.status !== 'done'

  return (
    <main className="min-h-screen bg-background">


      <div className="max-w-4xl mx-auto px-4 py-8 md:py-12">
        {/* Hero Section */}
        {!uploadedImage && (
          <div className="text-center mb-8">
            <h1 className="text-4xl md:text-6xl font-bold mb-4 text-balance text-foreground">
              make them dance
            </h1>
          </div>
        )}

        {/* Upload Area */}
        {!uploadedImage && (
          <Card
            className={`relative overflow-hidden transition-all duration-300 cursor-pointer group ${
              isDragging
                ? 'border-primary border-2 bg-primary/5 scale-[1.02]'
                : 'border-dashed border-2 hover:border-primary/50 hover:bg-muted/50'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="p-12 md:p-16 flex flex-col items-center justify-center text-center">
              <div className={`w-20 h-20 rounded-2xl mb-6 flex items-center justify-center transition-all ${
                isDragging ? 'bg-primary scale-110' : 'bg-muted group-hover:bg-primary/10'
              }`}>
                <Upload className={`w-10 h-10 transition-colors ${
                  isDragging ? 'text-primary-foreground' : 'text-muted-foreground group-hover:text-primary'
                }`} />
              </div>
              <h3 className="text-xl font-semibold mb-2">Drop your photo here</h3>
              <p className="text-muted-foreground mb-4">or click to browse</p>
              <p className="text-sm text-muted-foreground/70">Supports JPG, PNG, WebP</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
            />
          </Card>
        )}

        {/* Uploaded Image & Controls */}
        {uploadedImage && !generatedGif && (
          <div className="space-y-6">
            {/* Preview Card */}
            <Card className="overflow-hidden">
              <div className="aspect-square max-w-md mx-auto relative bg-muted">
                <img
                  src={uploadedImage}
                  alt="Uploaded"
                  className="w-full h-full object-contain"
                />
                {isGenerating && (
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background/80 backdrop-blur-sm"
                    role="status"
                    aria-live="polite"
                  >
                    <Loader2 className="w-12 h-12 text-primary animate-spin" />
                    <p className="text-sm font-medium text-foreground px-6 text-center text-balance">
                      {processing.message}
                    </p>
                    <span className="sr-only">Generating your dancing GIF</span>
                  </div>
                )}
              </div>
            </Card>

            {/* Generate Button */}
            <Button
              size="lg"
              className="w-full py-6 text-lg font-semibold"
              onClick={generateDanceGif}
              disabled={processing.status !== 'idle' && processing.status !== 'error' || !ffmpegLoaded}
            >
              {processing.status !== 'idle' && processing.status !== 'error' && processing.status !== 'done' ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  {processing.message}
                </>
              ) : !ffmpegLoaded ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Loading FFmpeg...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  Make Me Dance!
                </>
              )}
            </Button>

            {/* Progress Bar */}
            {processing.status !== 'idle' && processing.status !== 'error' && processing.status !== 'done' && (
              <div className="space-y-2">
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-500 rounded-full"
                    style={{ width: `${processing.progress}%` }}
                  />
                </div>
                <p className="text-sm text-center text-muted-foreground">{processing.message}</p>
              </div>
            )}

            {/* Error State */}
            {processing.status === 'error' && (
              <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-center">
                <p className="text-destructive font-medium">{processing.message}</p>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => setProcessing({ status: 'idle', progress: 0, message: '' })}>
                  Try Again
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Generated GIF Result */}
        {generatedGif && (
          <div className="space-y-6">
            <Card className="overflow-hidden bg-gradient-to-br from-primary/5 to-accent/5">
              <div className="p-6 text-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary font-medium text-sm mb-4">
                  <PartyPopper className="w-4 h-4" />
                  Your dance is ready!
                </div>
                <div className="aspect-square max-w-md mx-auto rounded-xl overflow-hidden bg-muted shadow-lg">
                  <img
                    src={generatedGif}
                    alt="Dancing GIF"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            </Card>


          </div>
        )}

      </div>
    </main>
  )
}
