'use client'

import { useState, useCallback, useRef, useTransition } from 'react'
import { Upload, Sparkles, Loader2, Zap, Gem, RotateCcw, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { generateDanceFrames, type DanceSpeed } from './actions'
import { TestPhoto } from './test-photo'
import { prepareImage, framesToVideoUrl, type VideoFormat } from './media'

type PathwayStatus = 'idle' | 'generating' | 'assembling' | 'done' | 'error'

interface Pathway {
  status: PathwayStatus
  videoUrl: string | null
  mimeType: string
  message: string
}

const PATHWAY_META: Record<
  DanceSpeed,
  { label: string; sub: string; format: VideoFormat; icon: typeof Zap; accent: string }
> = {
  fast: {
    label: 'Fast',
    sub: 'Gemini 2.5 Flash Image',
    format: 'webm',
    icon: Zap,
    accent: 'text-chart-1',
  },
  slow: {
    label: 'Premium',
    sub: 'Gemini 3.1 Flash Image',
    format: 'mp4',
    icon: Gem,
    accent: 'text-chart-4',
  },
}

const IDLE_PATHWAY: Pathway = { status: 'idle', videoUrl: null, mimeType: '', message: '' }

export default function DanceGIFPage() {
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [pathways, setPathways] = useState<Record<DanceSpeed, Pathway>>({
    fast: IDLE_PATHWAY,
    slow: IDLE_PATHWAY,
  })
  const [isPending, startTransition] = useTransition()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file')
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      setUploadedImage(e.target?.result as string)
      setPathways({ fast: IDLE_PATHWAY, slow: IDLE_PATHWAY })
    }
    reader.readAsDataURL(file)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFileSelect(file)
    },
    [handleFileSelect],
  )

  const setPathway = (speed: DanceSpeed, next: Partial<Pathway>) => {
    setPathways((prev) => ({ ...prev, [speed]: { ...prev[speed], ...next } }))
  }

  const runPathway = async (speed: DanceSpeed, imageBase64: string) => {
    setPathway(speed, { status: 'generating', videoUrl: null, message: 'Generating dance frames...' })
    try {
      const result = await generateDanceFrames(imageBase64, speed)

      if (result.error || result.frames.length === 0) {
        setPathway(speed, { status: 'error', message: result.error ?? 'No frames generated' })
        return
      }

      const format = PATHWAY_META[speed].format
      setPathway(speed, { status: 'assembling', message: `Assembling ${format.toUpperCase()} video...` })
      const { url, mimeType } = await framesToVideoUrl(result.frames, format)
      setPathway(speed, { status: 'done', videoUrl: url, mimeType, message: 'Ready!' })
    } catch (error) {
      setPathway(speed, {
        status: 'error',
        message: error instanceof Error ? error.message : 'Something went wrong',
      })
    }
  }

  const makeThemDance = () => {
    if (!uploadedImage) return
    setPathways({
      fast: { ...IDLE_PATHWAY, status: 'generating', message: 'Generating dance frames...' },
      slow: { ...IDLE_PATHWAY, status: 'generating', message: 'Generating dance frames...' },
    })

    startTransition(async () => {
      const imageBase64 = await prepareImage(uploadedImage)
      await Promise.all([runPathway('fast', imageBase64), runPathway('slow', imageBase64)])
    })
  }

  const reset = () => {
    setUploadedImage(null)
    setPathways({ fast: IDLE_PATHWAY, slow: IDLE_PATHWAY })
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const hasResults = pathways.fast.videoUrl !== null || pathways.slow.videoUrl !== null

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8 md:py-12">
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-6xl font-bold mb-3 text-balance text-foreground">
            make them dance
          </h1>
          <p className="text-muted-foreground text-pretty">
            Upload a photo for two six-second dance loops: a fast WebM and a premium MP4. Dance Again mixes a new routine.
          </p>
        </div>

        {!uploadedImage && (
          <Card
            className={`relative overflow-hidden transition-all duration-300 cursor-pointer group ${
              isDragging
                ? 'border-primary border-2 bg-primary/5 scale-[1.02]'
                : 'border-dashed border-2 hover:border-primary/50 hover:bg-muted/50'
            }`}
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={(e) => {
              e.preventDefault()
              setIsDragging(false)
            }}
            role="button"
            tabIndex={0}
            aria-label="Choose a reference photo"
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                fileInputRef.current?.click()
              }
            }}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="p-12 md:p-16 flex flex-col items-center justify-center text-center">
              <div
                className={`w-20 h-20 rounded-2xl mb-6 flex items-center justify-center transition-all ${
                  isDragging ? 'bg-primary scale-110' : 'bg-muted group-hover:bg-primary/10'
                }`}
              >
                <Upload
                  className={`w-10 h-10 transition-colors ${
                    isDragging
                      ? 'text-primary-foreground'
                      : 'text-muted-foreground group-hover:text-primary'
                  }`}
                />
              </div>
              <h3 className="text-xl font-semibold mb-2">Drop your photo here</h3>
              <p className="text-muted-foreground mb-4">or tap to browse</p>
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

        {!uploadedImage && <TestPhoto onSelect={setUploadedImage} />}

        {uploadedImage && (
          <div className="space-y-6">
            {!hasResults && !isPending && (
              <Card className="overflow-hidden">
                <div className="aspect-square max-w-sm mx-auto relative bg-muted">
                  <img
                    src={uploadedImage || '/placeholder.svg'}
                    alt="Selected dance reference"
                    className="w-full h-full object-contain"
                  />
                </div>
              </Card>
            )}

            {(hasResults || isPending || pathways.fast.status === 'error' || pathways.slow.status === 'error') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(['fast', 'slow'] as DanceSpeed[]).map((speed) => (
                  <PathwayCard key={speed} speed={speed} pathway={pathways[speed]} />
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                size="lg"
                className="flex-1 py-6 text-lg font-semibold"
                onClick={makeThemDance}
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Making them dance...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 mr-2" />
                    {hasResults ? 'Dance Again' : 'Make Me Dance!'}
                  </>
                )}
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="py-6 bg-transparent"
                onClick={reset}
                disabled={isPending}
              >
                <RotateCcw className="w-5 h-5 mr-2" />
                New Photo
              </Button>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

function PathwayCard({ speed, pathway }: { speed: DanceSpeed; pathway: Pathway }) {
  const meta = PATHWAY_META[speed]
  const Icon = meta.icon
  const busy = pathway.status === 'generating' || pathway.status === 'assembling'

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/40">
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${meta.accent}`} />
          <div className="leading-tight">
            <p className="text-sm font-semibold">{meta.label}</p>
            <p className="text-xs text-muted-foreground">{meta.sub}</p>
          </div>
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-1 rounded-md bg-muted text-muted-foreground">
          {meta.format}
        </span>
      </div>

      <div className="aspect-square relative bg-muted">
        {pathway.status === 'done' && pathway.videoUrl && (
          <>
            <video
              src={pathway.videoUrl}
              className="w-full h-full object-contain"
              autoPlay
              loop
              muted
              playsInline
              aria-label={`${meta.label} looping dance video`}
            />
            <a
              href={pathway.videoUrl}
              download={`dance-${speed}.${meta.format}`}
              className="absolute bottom-2 right-2 inline-flex items-center justify-center w-11 h-11 rounded-full bg-background/80 backdrop-blur-sm text-foreground shadow-sm"
              aria-label={`Download ${meta.label} ${meta.format.toUpperCase()} video`}
            >
              <Download className="w-5 h-5" />
            </a>
          </>
        )}

        {busy && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/70 backdrop-blur-sm"
            role="status"
            aria-live="polite"
          >
            <Loader2 className={`w-10 h-10 animate-spin ${meta.accent}`} />
            <p className="text-sm font-medium text-foreground px-4 text-center text-balance">
              {pathway.message}
            </p>
          </div>
        )}

        {pathway.status === 'error' && (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <p className="text-sm text-destructive text-center text-balance">{pathway.message}</p>
          </div>
        )}
      </div>
    </Card>
  )
}
