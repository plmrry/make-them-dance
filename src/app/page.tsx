"use client";

import { useState, useCallback, useRef, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Upload,
  Sparkles,
  Loader2,
  Zap,
  Gem,
  RotateCcw,
  Download,
} from "lucide-react";
import type { DanceJobReference } from "./dance-job";
import type { RecentDanceRun } from "./dance-run-list";
import type { VideoFormat } from "./media";
import type { DanceSpeed } from "./models";
import {
  getDanceGeneration,
  getDanceLogs,
  getRecentDanceRuns,
  startDanceGeneration,
} from "./actions";
import { DanceRunList } from "./dance-run-list";
import { prepareImage, framesToVideoUrl } from "./media";
import { models } from "./models";
import { TestPhoto } from "./test-photo";

type PathwayStatus = "idle" | "generating" | "assembling" | "done" | "error";

interface Pathway {
  status: PathwayStatus;
  videoUrl: string | null;
  mimeType: string;
  message: string;
}

const PATHWAY_META: Record<
  DanceSpeed,
  {
    label: string;
    sub: string;
    format: VideoFormat;
    icon: typeof Zap;
    accent: string;
  }
> = {
  fast: {
    label: "Fast",
    sub: models.fast,
    format: "webm",
    icon: Zap,
    accent: "text-chart-1",
  },
  slow: {
    label: "Premium",
    sub: models.slow,
    format: "mp4",
    icon: Gem,
    accent: "text-chart-4",
  },
};

const IDLE_PATHWAY: Pathway = {
  status: "idle",
  videoUrl: null,
  mimeType: "",
  message: "",
};

export default function DanceGIFPage() {
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pathways, setPathways] = useState<Record<DanceSpeed, Pathway>>({
    fast: IDLE_PATHWAY,
    slow: IDLE_PATHWAY,
  });
  const [isPending, startTransition] = useTransition();
  const [recentRuns, setRecentRuns] = useState<
    Record<string, RecentDanceRun[]>
  >({});
  const [latestLogs, setLatestLogs] = useState<{
    runId: string;
    speed: DanceSpeed;
    lines: string[];
  } | null>(null);
  const jobsByPhoto = useRef(
    new Map<string, (DanceJobReference & { speed: DanceSpeed })[]>(),
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      setUploadedImage(e.target?.result as string);
      setPathways({ fast: IDLE_PATHWAY, slow: IDLE_PATHWAY });
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFileSelect(file);
    },
    [handleFileSelect],
  );

  const setPathway = (speed: DanceSpeed, next: Partial<Pathway>) => {
    setPathways((prev) => ({ ...prev, [speed]: { ...prev[speed], ...next } }));
  };

  const runPathway = async (
    speed: DanceSpeed,
    imageBase64: string,
    photo: string,
  ) => {
    setPathway(speed, {
      status: "generating",
      videoUrl: null,
      message: "Generating dance frames...",
    });
    let started = false;
    try {
      const job = await startDanceGeneration(imageBase64, speed);
      if ("error" in job) throw new Error(job.error);
      const { runId, token } = job;
      setLatestLogs({ runId, speed, lines: [] });
      let logIndex = 0;
      const updateLogs = async () => {
        let hasMore = false;
        do {
          const batch = await getDanceLogs(runId, token, logIndex).catch(
            () => null,
          );
          if (!batch) return;
          const { lines } = batch;
          if (lines.length > 0) {
            logIndex += lines.length;
            setLatestLogs((previous) =>
              previous?.runId === runId
                ? { ...previous, lines: [...previous.lines, ...lines] }
                : previous,
            );
          }
          hasMore = batch.hasMore;
        } while (hasMore);
      };
      const jobs = [
        { runId, token, speed },
        ...(jobsByPhoto.current.get(photo) ?? []),
      ].slice(0, 6);
      jobsByPhoto.current.set(photo, jobs);
      started = true;
      const newRun: RecentDanceRun = {
        runId,
        speed,
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      setRecentRuns((previous) => ({
        ...previous,
        [photo]: [newRun, ...(previous[photo] ?? [])].slice(0, 6),
      }));

      let displayedStatus: RecentDanceRun["status"] = "pending";
      const readProgress = async () => {
        const result = await getDanceGeneration(runId, token);
        await updateLogs();
        return result;
      };
      let result = await readProgress();
      while (result.status === "pending" || result.status === "running") {
        const { status } = result;
        if (status !== displayedStatus) {
          displayedStatus = status;
          setRecentRuns((previous) => ({
            ...previous,
            [photo]: (previous[photo] ?? []).map((run) =>
              run.runId === runId ? { ...run, status } : run,
            ),
          }));
        }
        await new Promise<void>((resolve) => setTimeout(resolve, 2_000));
        result = await readProgress();
      }
      if (result.status !== "completed") {
        throw new Error(result.error ?? "Could not render this dance.");
      }
      if (result.frames.length === 0) throw new Error("No frames generated");

      const format = PATHWAY_META[speed].format;
      setPathway(speed, {
        status: "assembling",
        message: `Assembling ${format.toUpperCase()} video...`,
      });
      const { url, mimeType } = await framesToVideoUrl(result.frames, format);
      setPathway(speed, {
        status: "done",
        videoUrl: url,
        mimeType,
        message: "Ready!",
      });
    } catch (error) {
      setPathway(speed, {
        status: "error",
        message:
          error instanceof Error ? error.message : "Something went wrong",
      });
    } finally {
      if (started) {
        const jobs = jobsByPhoto.current.get(photo) ?? [];
        const runs = await getRecentDanceRuns(jobs).catch(() => null);
        if (runs) {
          const speeds = new Map(
            jobs.map(({ runId, speed }) => [runId, speed]),
          );
          const history = runs.flatMap((run) => {
            const speed = speeds.get(run.runId);
            return speed ? [{ ...run, speed }] : [];
          });
          setRecentRuns((previous) => ({ ...previous, [photo]: history }));
        }
      }
    }
  };

  const makeThemDance = () => {
    if (!uploadedImage) return;
    setPathways({
      fast: {
        ...IDLE_PATHWAY,
        status: "generating",
        message: "Generating dance frames...",
      },
      slow: {
        ...IDLE_PATHWAY,
        status: "generating",
        message: "Waiting for the fast render...",
      },
    });

    startTransition(async () => {
      const imageBase64 = await prepareImage(uploadedImage);
      await runPathway("fast", imageBase64, uploadedImage);
      await runPathway("slow", imageBase64, uploadedImage);
    });
  };

  const reset = () => {
    setUploadedImage(null);
    setPathways({ fast: IDLE_PATHWAY, slow: IDLE_PATHWAY });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const hasResults =
    pathways.fast.videoUrl !== null || pathways.slow.videoUrl !== null;
  const latestRuns = Object.values(recentRuns)
    .flat()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-8 md:py-12">
        <div className="mb-8 text-center">
          <h1 className="mb-3 text-4xl font-bold text-balance text-foreground md:text-6xl">
            Make Them Dance
          </h1>
          <p className="text-pretty text-muted-foreground">
            Upload a photo of a person. Make them dance.
          </p>
        </div>

        {!uploadedImage && (
          <Card
            className={`group relative cursor-pointer overflow-hidden transition-all duration-300 ${
              isDragging
                ? "scale-[1.02] border-2 border-primary bg-primary/5"
                : "border-2 border-dashed hover:border-primary/50 hover:bg-muted/50"
            }`}
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            role="button"
            tabIndex={0}
            aria-label="Choose a reference photo"
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="flex flex-col items-center justify-center p-12 text-center md:p-16">
              <div
                className={`mb-6 flex h-20 w-20 items-center justify-center rounded-2xl transition-all ${
                  isDragging
                    ? "scale-110 bg-primary"
                    : "bg-muted group-hover:bg-primary/10"
                }`}
              >
                <Upload
                  className={`h-10 w-10 transition-colors ${
                    isDragging
                      ? "text-primary-foreground"
                      : "text-muted-foreground group-hover:text-primary"
                  }`}
                />
              </div>
              <h3 className="mb-2 text-xl font-semibold">
                Drop your photo here
              </h3>
              <p className="mb-4 text-muted-foreground">or tap to browse</p>
              <p className="text-sm text-muted-foreground/70">
                Supports JPG, PNG, WebP
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) =>
                e.target.files?.[0] && handleFileSelect(e.target.files[0])
              }
            />
          </Card>
        )}

        {!uploadedImage && (
          <TestPhoto onSelect={setUploadedImage} recentRuns={recentRuns} />
        )}

        {uploadedImage && (
          <div className="space-y-6">
            <Card className="overflow-hidden">
              <div className="relative mx-auto aspect-square max-w-sm bg-muted">
                <img
                  src={uploadedImage}
                  alt="Selected dance reference"
                  className="h-full w-full object-contain"
                />
              </div>
            </Card>

            {(hasResults ||
              isPending ||
              pathways.fast.status === "error" ||
              pathways.slow.status === "error") && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(["fast", "slow"] as DanceSpeed[]).map((speed) => (
                  <PathwayCard
                    key={speed}
                    speed={speed}
                    pathway={pathways[speed]}
                  />
                ))}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                className="flex-1 py-6 text-lg font-semibold"
                onClick={makeThemDance}
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Making them dance...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-5 w-5" />
                    {hasResults ? "Dance Again" : "Make Me Dance!"}
                  </>
                )}
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="bg-transparent py-6"
                onClick={reset}
                disabled={isPending}
              >
                <RotateCcw className="mr-2 h-5 w-5" />
                New Photo
              </Button>
            </div>
          </div>
        )}

        <DanceRunList runs={latestRuns} emptyMessage="No recent runs yet." />
        {latestLogs && (
          <section aria-labelledby="workflow-logs" className="mt-6 space-y-2">
            <h2 id="workflow-logs" className="text-sm font-semibold">
              Workflow logs · {PATHWAY_META[latestLogs.speed].label}
            </h2>
            <pre
              key={latestLogs.runId}
              aria-labelledby="workflow-logs"
              tabIndex={0}
              className="h-64 overflow-y-auto rounded-lg border bg-muted p-4 font-mono text-xs break-words whitespace-pre-wrap"
            >
              {latestLogs.lines.length > 0
                ? latestLogs.lines.join("\n")
                : "Waiting for workflow logs…"}
            </pre>
          </section>
        )}
      </div>
    </main>
  );
}

function PathwayCard({
  speed,
  pathway,
}: {
  speed: DanceSpeed;
  pathway: Pathway;
}) {
  const meta = PATHWAY_META[speed];
  const Icon = meta.icon;
  const busy =
    pathway.status === "generating" || pathway.status === "assembling";

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2">
          <Icon className={`h-4 w-4 ${meta.accent}`} />
          <div className="leading-tight">
            <p className="text-sm font-semibold">{meta.label}</p>
            <p className="text-xs text-muted-foreground">{meta.sub}</p>
          </div>
        </div>
        <span className="rounded-md bg-muted px-2 py-1 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
          {meta.format}
        </span>
      </div>

      <div className="relative aspect-square bg-muted">
        {pathway.status === "done" && pathway.videoUrl && (
          <>
            <video
              src={pathway.videoUrl}
              className="h-full w-full object-contain"
              autoPlay
              loop
              muted
              playsInline
              aria-label={`${meta.label} looping dance video`}
            />
            <a
              href={pathway.videoUrl}
              download={`dance-${speed}.${meta.format}`}
              className="absolute right-2 bottom-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-background/80 text-foreground shadow-sm backdrop-blur-sm"
              aria-label={`Download ${meta.label} ${meta.format.toUpperCase()} video`}
            >
              <Download className="h-5 w-5" />
            </a>
          </>
        )}

        {busy && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/70 backdrop-blur-sm"
            role="status"
            aria-live="polite"
          >
            <Loader2 className={`h-10 w-10 animate-spin ${meta.accent}`} />
            <p className="px-4 text-center text-sm font-medium text-balance text-foreground">
              {pathway.message}
            </p>
          </div>
        )}

        {pathway.status === "error" && (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <p className="text-center text-sm text-balance text-destructive">
              {pathway.message}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}
