'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { Upload, Sparkles, Loader2, PartyPopper, ChevronDown, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const IMAGE_MODELS = [
  { 
    id: 'google/gemini-2.0-flash-exp-image-generation', 
    name: 'Gemini 2.0 Flash', 
    speed: 'fast',
    description: 'Fast image generation'
  },
  { 
    id: 'google/gemini-3.1-flash-image-preview', 
    name: 'Gemini 3.1 Flash', 
    speed: 'medium',
    description: 'Balanced quality & speed'
  },
  { 
    id: 'openai/gpt-image-1', 
    name: 'GPT Image 1', 
    speed: 'slow',
    description: 'High quality, slower'
  },
] as const

type ModelId = typeof IMAGE_MODELS[number]['id']

interface ProcessingState {
  status: 'idle' | 'uploading' | 'analyzing' | 'generating' | 'creating-gif' | 'done' | 'error'
  progress: number
  message: string
}

export default function DanceGIFPage() {
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [selectedModel, setSelectedModel] = useState<ModelId>('google/gemini-2.0-flash-exp-image-generation')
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

  const createGifFromFrames = async (frames: string[]): Promise<string> => {
    if (!ffmpegRef.current || !ffmpegLoaded) {
      throw new Error('FFmpeg not loaded')
    }

    const ffmpeg = ffmpegRef.current
    const { fetchFile } = await import('@ffmpeg/util')

    // Write each frame to FFmpeg's virtual filesystem
    for (let i = 0; i < frames.length; i++) {
      const frameData = frames[i].startsWith('data:') 
        ? frames[i] 
        : `data:image/png;base64,${frames[i]}`
      
      await ffmpeg.writeFile(`frame${i.toString().padStart(3, '0')}.png`, await fetchFile(frameData))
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

    setProcessing({ status: 'uploading', progress: 5, message: 'Preparing your image...' })

    try {
      // Extract base64 data from data URL
      const base64Data = uploadedImage.split(',')[1]

      // Call the API with SSE streaming
      const response = await fetch('/api/generate-dance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Data,
          danceStyle: 'disco',
          model: selectedModel,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to start generation')
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      
      if (!reader) {
        throw new Error('No response stream')
      }

      let frames: string[] = []
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        let currentEvent = ''
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            currentEvent = line.slice(7)
          } else if (line.startsWith('data: ')) {
            const data = JSON.parse(line.slice(6))
            
            if (currentEvent === 'status') {
              setProcessing({ 
                status: 'generating', 
                progress: data.progress, 
                message: data.message 
              })
            } else if (currentEvent === 'frame') {
              setProcessing({ 
                status: 'generating', 
                progress: data.progress || 70, 
                message: data.message 
              })
            } else if (currentEvent === 'complete') {
              frames = data.frames || []
            } else if (currentEvent === 'error') {
              throw new Error(data.message)
            }
          }
        }
      }

      // Create GIF from frames
      if (frames.length > 0) {
        setProcessing({ status: 'creating-gif', progress: 90, message: 'Assembling your GIF...' })
        const gifUrl = await createGifFromFrames(frames)
        setGeneratedGif(gifUrl)
        setProcessing({ status: 'done', progress: 100, message: 'Your dance is ready!' })
      } else {
        // Demo mode
        setProcessing({ status: 'creating-gif', progress: 90, message: 'Creating demo animation...' })
        const demoFrames = await createDemoFrames(uploadedImage)
        const gifUrl = await createGifFromFrames(demoFrames)
        setGeneratedGif(gifUrl)
        setProcessing({ status: 'done', progress: 100, message: 'Demo dance ready!' })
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
              </div>
            </Card>

            {/* Model Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Model</label>
              <Select value={selectedModel} onValueChange={(v) => setSelectedModel(v as ModelId)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {IMAGE_MODELS.map((model) => (
                    <SelectItem key={model.id} value={model.id}>
                      <div className="flex items-center gap-3">
                        <span>{model.name}</span>
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${
                          model.speed === 'fast' 
                            ? 'bg-green-500/20 text-green-400' 
                            : model.speed === 'medium'
                            ? 'bg-yellow-500/20 text-yellow-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}>
                          <Zap className="w-3 h-3" />
                          {model.speed}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {IMAGE_MODELS.find(m => m.id === selectedModel)?.description}
              </p>
            </div>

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

            {/* Progress Display */}
            {processing.status !== 'idle' && processing.status !== 'error' && processing.status !== 'done' && (
              <Card className="p-6 space-y-4">
                <div className="space-y-2">
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-foreground transition-all duration-300 rounded-full"
                      style={{ width: `${processing.progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Progress</span>
                    <span>{processing.progress}%</span>
                  </div>
                </div>
                <div className="font-mono text-sm text-foreground bg-muted/50 rounded-lg p-4 min-h-[60px]">
                  {processing.message}
                </div>
              </Card>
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
