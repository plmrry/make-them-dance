"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Download,
  Gem,
  Loader2,
  RotateCcw,
  Sparkles,
  Upload,
  Zap,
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
import { framesToVideoUrl, prepareImage } from "./media";
import { models } from "./models";
import { TestPhoto } from "./test-photo";

type PathwayStatus = "assembling" | "done" | "error" | "generating" | "idle";

interface Pathway {
  message: string;
  mimeType: string;
  status: PathwayStatus;
  videoUrl: null | string;
}

const PATHWAY_META: Record<
  DanceSpeed,
  {
    accent: string;
    format: VideoFormat;
    icon: typeof Zap;
    label: string;
    sub: string;
  }
> = {
  fast: {
    accent: "text-chart-1",
    format: "webm",
    icon: Zap,
    label: "Fast",
    sub: models.fast,
  },
  slow: {
    accent: "text-chart-4",
    format: "mp4",
    icon: Gem,
    label: "Premium",
    sub: models.slow,
  },
};

const IDLE_PATHWAY: Pathway = {
  message: "",
  mimeType: "",
  status: "idle",
  videoUrl: null,
};

export default function DanceGIFPage() {
  const [uploadedImage, setUploadedImage] = React.useState<null | string>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [pathways, setPathways] = React.useState<Record<DanceSpeed, Pathway>>({
    fast: IDLE_PATHWAY,
    slow: IDLE_PATHWAY,
  });
  const [isPending, startTransition] = React.useTransition();
  const [recentRuns, setRecentRuns] = React.useState<
    Record<string, RecentDanceRun[]>
  >({});
  const [latestLogs, setLatestLogs] = React.useState<{
    lines: string[];
    runId: string;
    speed: DanceSpeed;
  } | null>(null);
  const jobsByPhoto = React.useRef(
    new Map<string, ({ speed: DanceSpeed } & DanceJobReference)[]>(),
  );
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileSelect = React.useCallback((file: File) => {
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

  const handleDrop = React.useCallback(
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
      message: "Generating dance frames...",
      status: "generating",
      videoUrl: null,
    });
    let started = false;
    try {
      const job = await startDanceGeneration(imageBase64, speed);
      if ("error" in job) throw new Error(job.error);
      const { runId, token } = job;
      setLatestLogs({ lines: [], runId, speed });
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
        { runId, speed, token },
        ...(jobsByPhoto.current.get(photo) ?? []),
      ].slice(0, 6);
      jobsByPhoto.current.set(photo, jobs);
      started = true;
      const newRun: RecentDanceRun = {
        createdAt: new Date().toISOString(),
        runId,
        speed,
        status: "pending",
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
        message: `Assembling ${format.toUpperCase()} video...`,
        status: "assembling",
      });
      const { mimeType, url } = await framesToVideoUrl(result.frames, format);
      setPathway(speed, {
        message: "Ready!",
        mimeType,
        status: "done",
        videoUrl: url,
      });
    } catch (error) {
      setPathway(speed, {
        message:
          error instanceof Error ? error.message : "Something went wrong",
        status: "error",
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
        message: "Generating dance frames...",
        status: "generating",
      },
      slow: {
        ...IDLE_PATHWAY,
        message: "Waiting for the fast render...",
        status: "generating",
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
            aria-label="Choose a reference photo"
            className={`group relative cursor-pointer overflow-hidden transition-all duration-300 ${
              isDragging
                ? "scale-[1.02] border-2 border-primary bg-primary/5"
                : "border-2 border-dashed hover:border-primary/50 hover:bg-muted/50"
            }`}
            onClick={() => fileInputRef.current?.click()}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDrop={handleDrop}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            role="button"
            tabIndex={0}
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
              accept="image/*"
              className="hidden"
              onChange={(e) =>
                e.target.files?.[0] && handleFileSelect(e.target.files[0])
              }
              ref={fileInputRef}
              type="file"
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
                  alt="Selected dance reference"
                  className="h-full w-full object-contain"
                  src={uploadedImage}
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
                    pathway={pathways[speed]}
                    speed={speed}
                  />
                ))}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                className="flex-1 py-6 text-lg font-semibold"
                disabled={isPending}
                onClick={makeThemDance}
                size="lg"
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
                className="bg-transparent py-6"
                disabled={isPending}
                onClick={reset}
                size="lg"
                variant="outline"
              >
                <RotateCcw className="mr-2 h-5 w-5" />
                New Photo
              </Button>
            </div>
          </div>
        )}

        <DanceRunList emptyMessage="No recent runs yet." runs={latestRuns} />
        {latestLogs && (
          <section aria-labelledby="workflow-logs" className="mt-6 space-y-2">
            <h2 className="text-sm font-semibold" id="workflow-logs">
              Workflow logs · {PATHWAY_META[latestLogs.speed].label}
            </h2>
            <pre
              aria-labelledby="workflow-logs"
              className="h-64 overflow-y-auto rounded-lg border bg-muted p-4 font-mono text-xs break-words whitespace-pre-wrap"
              key={latestLogs.runId}
              tabIndex={0}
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
  pathway,
  speed,
}: {
  pathway: Pathway;
  speed: DanceSpeed;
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
              aria-label={`${meta.label} looping dance video`}
              autoPlay
              className="h-full w-full object-contain"
              loop
              muted
              playsInline
              src={pathway.videoUrl}
            />
            <a
              aria-label={`Download ${meta.label} ${meta.format.toUpperCase()} video`}
              className="absolute right-2 bottom-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-background/80 text-foreground shadow-sm backdrop-blur-sm"
              download={`dance-${speed}.${meta.format}`}
              href={pathway.videoUrl}
            >
              <Download className="h-5 w-5" />
            </a>
          </>
        )}

        {busy && (
          <div
            aria-live="polite"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/70 backdrop-blur-sm"
            role="status"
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
