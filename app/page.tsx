'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { Upload, Sparkles, Loader2, Zap, Check, X, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

// Only multi-modal models that support image input + image output
const IMAGE_MODELS = [
  { 
    id: 'google/gemini-3.1-flash-image-preview', 
    name: 'Gemini 3.1 Flash', 
    speed: 'fast',
  },
  { 
    id: 'google/gemini-3-pro-image', 
    name: 'Gemini 3 Pro', 
    speed: 'slow',
  },
] as const

type ModelId = typeof IMAGE_MODELS[number]['id']

interface ModelState {
  status: 'idle' | 'generating' | 'done' | 'error'
  progress: number
  message: string
  frames: string[]
}

export default function DanceGIFPage() {
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [modelStates, setModelStates] = useState<Record<ModelId, ModelState>>(() => {
    const initial: Record<string, ModelState> = {}
    IMAGE_MODELS.forEach(m => {
      initial[m.id] = { status: 'idle', progress: 0, message: '', frames: [] }
    })
    return initial as Record<ModelId, ModelState>
  })
  const [isGenerating, setIsGenerating] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [selectedModel, setSelectedModel] = useState<ModelId | null>(null)
  const [generatedGif, setGeneratedGif] = useState<string | null>(null)
  const [isCreatingGif, setIsCreatingGif] = useState(false)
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
      } catch (error) {
        console.error('Failed to load FFmpeg:', error)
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
      setSelectedModel(null)
      setGeneratedGif(null)
      // Reset all model states
      setModelStates(() => {
        const reset: Record<string, ModelState> = {}
        IMAGE_MODELS.forEach(m => {
          reset[m.id] = { status: 'idle', progress: 0, message: '', frames: [] }
        })
        return reset as Record<ModelId, ModelState>
      })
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

  const updateModelState = (modelId: ModelId, updates: Partial<ModelState>) => {
    setModelStates(prev => ({
      ...prev,
      [modelId]: { ...prev[modelId], ...updates }
    }))
  }

  const generateForModel = async (modelId: ModelId, base64Data: string) => {
    updateModelState(modelId, { status: 'generating', progress: 5, message: 'Starting...', frames: [] })

    try {
      const response = await fetch('/api/generate-dance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Data,
          danceStyle: 'disco',
          model: modelId,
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
              updateModelState(modelId, { 
                progress: data.progress, 
                message: data.message 
              })
            } else if (currentEvent === 'frame') {
              // Update frames array incrementally
              console.log(`[v0] ${modelId} received frame event:`, { 
                hasFrame: !!data.frame, 
                frameLength: data.frame?.length,
                index: data.index 
              })
              if (data.frame) {
                frames = [...frames, data.frame]
                updateModelState(modelId, { 
                  progress: data.progress || 70, 
                  message: data.message,
                  frames: [...frames]
                })
              }
            } else if (currentEvent === 'complete') {
              console.log(`[v0] ${modelId} complete event:`, { 
                framesInData: data.frames?.length,
                framesCollected: frames.length 
              })
              frames = data.frames || frames
            } else if (currentEvent === 'error') {
              throw new Error(data.message)
            }
          }
        }
      }

      // Store the frames
      if (frames.length > 0) {
        updateModelState(modelId, { status: 'done', progress: 100, message: `${frames.length} frames`, frames })
      } else {
        // Demo mode for this model
        const demoFrames = await createDemoFrames(uploadedImage!)
        updateModelState(modelId, { status: 'done', progress: 100, message: 'Demo mode', frames: demoFrames })
      }

    } catch (error) {
      updateModelState(modelId, { 
        status: 'error', 
        progress: 0, 
        message: error instanceof Error ? error.message : 'Failed'
      })
    }
  }

  const generateAllModels = async () => {
    if (!uploadedImage) return

    setIsGenerating(true)
    setSelectedModel(null)
    setGeneratedGif(null)
    const base64Data = uploadedImage.split(',')[1]

    // Start all models in parallel
    const promises = IMAGE_MODELS.map(model => 
      generateForModel(model.id, base64Data)
    )

    await Promise.allSettled(promises)
    setIsGenerating(false)
  }

  const handleSelectModel = async (modelId: ModelId) => {
    const state = modelStates[modelId]
    if (state.status !== 'done' || state.frames.length === 0) return

    setSelectedModel(modelId)
    setIsCreatingGif(true)
    setGeneratedGif(null)

    try {
      const gifUrl = await createGifFromFrames(state.frames)
      setGeneratedGif(gifUrl)
    } catch (error) {
      console.error('Failed to create GIF:', error)
    } finally {
      setIsCreatingGif(false)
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

  const hasAnyResults = Object.values(modelStates).some(s => s.status === 'done' && s.frames.length > 0)

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-8 md:py-12">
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
            className={`relative overflow-hidden transition-all duration-300 cursor-pointer group max-w-2xl mx-auto ${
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
        {uploadedImage && (
          <div className="space-y-8">
            {/* Top section: Image preview and generate button */}
            <div className="flex flex-col md:flex-row gap-6 items-center">
              <Card className="overflow-hidden flex-shrink-0">
                <div className="w-32 h-32 relative bg-muted">
                  <img
                    src={uploadedImage}
                    alt="Uploaded"
                    className="w-full h-full object-contain"
                  />
                </div>
              </Card>

              <div className="flex-1 space-y-4">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Ready to dance?</h2>
                  <p className="text-muted-foreground">
                    {IMAGE_MODELS.length} models will each generate 5 dance poses
                  </p>
                </div>

                <Button
                  size="lg"
                  className="py-6 px-8 text-lg font-semibold"
                  onClick={generateAllModels}
                  disabled={isGenerating || !ffmpegLoaded}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : !ffmpegLoaded ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Loading FFmpeg...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      Make Them Dance!
                    </>
                  )}
                </Button>
              </div>

              {/* Generated GIF Preview */}
              {generatedGif && (
                <Card className="overflow-hidden flex-shrink-0">
                  <div className="p-2">
                    <p className="text-xs text-muted-foreground mb-2 text-center">Result</p>
                    <img
                      src={generatedGif}
                      alt="Generated GIF"
                      className="w-48 h-48 object-contain rounded"
                    />
                  </div>
                </Card>
              )}

              {isCreatingGif && (
                <Card className="overflow-hidden flex-shrink-0">
                  <div className="w-48 h-48 flex items-center justify-center">
                    <div className="text-center">
                      <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Creating GIF...</p>
                    </div>
                  </div>
                </Card>
              )}
            </div>

            {hasAnyResults && !isGenerating && (
              <p className="text-center text-muted-foreground">
                Click on a model&apos;s frames to create a GIF from them
              </p>
            )}

            {/* Model Results Grid */}
            <div className="space-y-6">
              {IMAGE_MODELS.map((model) => {
                const state = modelStates[model.id]
                const isSelected = selectedModel === model.id
                const canSelect = state.status === 'done' && state.frames.length > 0

                return (
                  <Card 
                    key={model.id} 
                    className={`p-4 transition-all ${
                      isSelected ? 'ring-2 ring-primary' : ''
                    } ${canSelect ? 'cursor-pointer hover:bg-muted/30' : ''}`}
                    onClick={() => canSelect && handleSelectModel(model.id)}
                  >
                    {/* Model Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{model.name}</span>
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${
                          model.speed === 'fast' 
                            ? 'bg-green-500/20 text-green-400' 
                            : 'bg-muted text-muted-foreground'
                        }`}>
                          <Zap className="w-3 h-3" />
                          {model.speed}
                        </span>
                        {state.status === 'generating' && (
                          <span className="text-xs text-muted-foreground ml-2">
                            {state.progress}%
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {state.status === 'done' && state.frames.length > 0 && (
                          <>
                            <Check className="w-4 h-4 text-green-500" />
                            {isSelected && (
                              <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">
                                Selected
                              </span>
                            )}
                          </>
                        )}
                        {state.status === 'error' && (
                          <X className="w-4 h-4 text-red-500" />
                        )}
                      </div>
                    </div>

                    {/* Frames Display */}
                    {state.status === 'idle' && (
                      <div className="h-24 flex items-center justify-center bg-muted/30 rounded-lg">
                        <span className="text-sm text-muted-foreground">Waiting to start...</span>
                      </div>
                    )}

                    {state.status === 'generating' && (
                      <div className="space-y-3">
                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-foreground transition-all duration-300 rounded-full"
                            style={{ width: `${state.progress}%` }}
                          />
                        </div>
                        <div className="font-mono text-xs text-muted-foreground">
                          {state.message}
                        </div>
                        {/* Show frames as they come in */}
                        {state.frames.length > 0 && (
                          <div className="flex gap-2 overflow-x-auto py-2">
                            {state.frames.map((frame, idx) => (
                              <div key={idx} className="flex-shrink-0 w-20 h-20 rounded bg-muted overflow-hidden">
                                <img 
                                  src={frame.startsWith('data:') ? frame : `data:image/png;base64,${frame}`}
                                  alt={`Frame ${idx + 1}`}
                                  className="w-full h-full object-contain"
                                />
                              </div>
                            ))}
                            {/* Placeholder for remaining frames */}
                            {Array.from({ length: 5 - state.frames.length }).map((_, idx) => (
                              <div key={`placeholder-${idx}`} className="flex-shrink-0 w-20 h-20 rounded bg-muted/50 flex items-center justify-center">
                                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {state.status === 'done' && state.frames.length > 0 && (
                      <div className="flex gap-2 overflow-x-auto py-2">
                        {state.frames.map((frame, idx) => (
                          <div key={idx} className="flex-shrink-0 w-24 h-24 rounded bg-muted overflow-hidden relative group/frame">
                            <img 
                              src={frame.startsWith('data:') ? frame : `data:image/png;base64,${frame}`}
                              alt={`Frame ${idx + 1}`}
                              className="w-full h-full object-contain"
                            />
                            <div className="absolute bottom-1 right-1 bg-background/80 text-xs px-1 rounded">
                              {idx + 1}
                            </div>
                          </div>
                        ))}
                        <div className="flex-shrink-0 w-24 h-24 rounded bg-primary/10 flex items-center justify-center">
                          <div className="text-center">
                            <Play className="w-6 h-6 text-primary mx-auto" />
                            <span className="text-xs text-primary">Make GIF</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {state.status === 'error' && (
                      <div className="h-24 flex items-center justify-center bg-red-500/10 rounded-lg">
                        <span className="text-sm text-red-400">{state.message}</span>
                      </div>
                    )}
                  </Card>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
