import { useRef, useEffect, useCallback, useState } from "react";
import { Play, Square, Video, Loader2, Timer, BookOpen, ImageUp } from "lucide-react";
import { useApp } from "../context/AppContext";
import { enableCamera, startCaptureLoop, stopCaptureLoop } from "../services/cameraController";

const FLASK_BASE = `${window.location.origin}/flask`;

async function uploadImageFile(
  file: File,
  knowledgeSource: string,
): Promise<unknown> {
  const form = new FormData();
  form.append("image", file);
  form.append("knowledge_source", knowledgeSource);
  const res = await fetch(`${FLASK_BASE}/api/process-frame`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`);
  }
  return (await res.json()).result;
}

const INTERVAL_OPTIONS = [10, 30, 60];

export function CameraView() {
  const app = useApp();
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [aspectRatio, setAspectRatio] = useState<string>("16 / 9");
  const [zoom, setZoom] = useState(1);
  const [uploadProcessing, setUploadProcessing] = useState(false);
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);
  const cameraContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = cameraContainerRef.current;
    if (!el) return;
    const prevent = (e: TouchEvent) => {
      if (e.touches.length < 2) e.preventDefault();
    };
    el.addEventListener("touchmove", prevent, { passive: false });
    return () => el.removeEventListener("touchmove", prevent);
  }, []);

  const handleEnableCamera = useCallback(async () => {
    if (!videoRef.current) return;
    await enableCamera(videoRef.current, {
      setCameraStatus: app.setCameraStatus,
      setCameraStream: app.setCameraStream,
      addLog: app.addLog,
    });
  }, [app.setCameraStatus, app.setCameraStream, app.addLog]);

  const handleStart = useCallback(async () => {
    if (app.isRunning) return;
    if (!videoRef.current) return;

    if (!app.cameraStream) {
      const ok = await enableCamera(videoRef.current, {
        setCameraStatus: app.setCameraStatus,
        setCameraStream: app.setCameraStream,
        addLog: app.addLog,
      });
      if (!ok) return;
    }

    app.setIsRunning(true);
    app.setCameraStatus("running");
    app.addLog(`Session started — capturing every ${app.captureIntervalSec}s (${app.knowledgeSource})`, "info");

    startCaptureLoop(
      videoRef.current,
      {
        setLastCaptureTime: app.setLastCaptureTime,
        setLastResultTime: app.setLastResultTime,
        setLatestAnswer: app.setLatestAnswer,
        setIsProcessing: app.setIsProcessing,
        addLog: app.addLog,
        setCameraStatus: app.setCameraStatus,
      },
      app.captureIntervalSec * 1000,
      app.knowledgeSource
    );
  }, [app]);

  const handleStop = useCallback(() => {
    stopCaptureLoop();
    app.setIsRunning(false);
    app.setIsProcessing(false);
    app.setCameraStatus(app.cameraStream ? "idle" : "camera-off");
    app.addLog("Session stopped", "info");
  }, [app]);

  const handleUploadFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      e.target.value = "";
      setUploadProcessing(true);
      app.addLog(`Uploading image: ${file.name}`, "info");
      try {
        const result = await uploadImageFile(file, app.knowledgeSource);
        app.setLatestAnswer(result as Parameters<typeof app.setLatestAnswer>[0]);
        app.setLastResultTime(new Date());
        app.setQuestionCount((prev) => prev + 1);
        app.addLog("Image analysed — switching to Answer tab", "success");
        app.setActiveTab("answer");
      } catch (err) {
        app.addLog(`Upload failed: ${(err as Error).message}`, "error");
      } finally {
        setUploadProcessing(false);
      }
    },
    [app],
  );

  const handleIntervalChange = useCallback((sec: number) => {
    app.setCaptureIntervalSec(sec);
    if (app.isRunning && videoRef.current) {
      app.addLog(`Interval changed to ${sec}s — restarting loop`, "info");
      startCaptureLoop(
        videoRef.current,
        {
          setLastCaptureTime: app.setLastCaptureTime,
          setLastResultTime: app.setLastResultTime,
          setLatestAnswer: app.setLatestAnswer,
          setIsProcessing: app.setIsProcessing,
          addLog: app.addLog,
          setCameraStatus: app.setCameraStatus,
        },
        sec * 1000,
        app.knowledgeSource
      );
    }
  }, [app]);

  useEffect(() => {
    const video = videoRef.current;
    if (video && app.cameraStream) {
      video.srcObject = app.cameraStream;

      const onMeta = () => {
        if (video.videoWidth && video.videoHeight) {
          setAspectRatio(`${video.videoWidth} / ${video.videoHeight}`);
        }
      };

      video.addEventListener("loadedmetadata", onMeta);
      video.play().catch(() => {});

      return () => video.removeEventListener("loadedmetadata", onMeta);
    }
  }, [app.cameraStream]);

  const logColors: Record<string, string> = {
    info: "text-gray-600",
    success: "text-green-600",
    error: "text-red-500",
    warn: "text-yellow-600",
  };

  return (
    <div className="flex flex-col h-full">
      <div
        ref={cameraContainerRef}
        className="mx-4 rounded-xl overflow-hidden bg-gray-900 relative flex items-center justify-center"
        style={{ aspectRatio, touchAction: "pinch-zoom" }}
        onTouchStart={(e) => {
          if (e.touches.length === 2) {
            const dx = e.touches[1].clientX - e.touches[0].clientX;
            const dy = e.touches[1].clientY - e.touches[0].clientY;
            pinchRef.current = { dist: Math.hypot(dx, dy), zoom };
          }
        }}
        onTouchMove={(e) => {
          if (e.touches.length === 2 && pinchRef.current) {
            const dx = e.touches[1].clientX - e.touches[0].clientX;
            const dy = e.touches[1].clientY - e.touches[0].clientY;
            const newDist = Math.hypot(dx, dy);
            const raw = pinchRef.current.zoom * (newDist / pinchRef.current.dist);
            setZoom(Math.min(5, Math.max(1, raw)));
          }
        }}
        onTouchEnd={() => { pinchRef.current = null; }}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
          style={{ transform: `scale(${zoom})`, transformOrigin: "center center", transition: zoom === 1 ? "transform 0.2s" : "none" }}
        />
        {!app.cameraStream && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-3">
            <Video size={40} className="text-gray-400" />
            <p className="text-sm text-gray-400">Camera not enabled</p>
          </div>
        )}
        {zoom > 1 && (
          <div className="absolute top-2 left-2 bg-black/60 rounded-lg px-2 py-1 text-white text-xs font-semibold">
            {zoom.toFixed(1)}×
          </div>
        )}
        {app.isProcessing && (
          <div className="absolute top-2 right-2 bg-black/60 rounded-full p-1.5">
            <Loader2 size={16} className="text-white animate-spin" />
          </div>
        )}
      </div>
      {zoom > 1 && (
        <button
          onClick={() => setZoom(1)}
          className="mx-auto mt-1 flex items-center gap-1 text-xs text-gray-700 font-medium"
        >
          Reset zoom
        </button>
      )}

      <div className="px-4 pt-3 flex gap-3">
        {!app.cameraStream && (
          <button
            onClick={handleEnableCamera}
            className="flex-1 flex items-center justify-center gap-2 bg-white text-gray-950 border border-gray-950 rounded-xl py-3 font-medium text-sm active:bg-gray-100 transition-colors"
          >
            <Video size={18} />
            Enable Camera
          </button>
        )}
        {!app.isRunning ? (
          <button
            onClick={handleStart}
            className="flex-1 flex items-center justify-center gap-2 bg-gray-950 text-white rounded-xl py-3 font-semibold text-sm active:bg-gray-800 transition-colors shadow-sm"
          >
            <Play size={18} />
            Start
          </button>
        ) : (
          <button
            onClick={handleStop}
            className="flex-1 flex items-center justify-center gap-2 bg-red-500 text-white rounded-xl py-3 font-semibold text-sm active:bg-red-600 transition-colors shadow-sm"
          >
            <Square size={18} />
            Stop
          </button>
        )}
      </div>

      <div className="px-4 pt-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleUploadFile}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadProcessing}
          className="w-full flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 rounded-xl py-2.5 font-medium text-sm active:bg-gray-50 transition-colors shadow-sm disabled:opacity-60"
        >
          {uploadProcessing ? (
            <>
              <Loader2 size={16} className="animate-spin text-gray-950" />
              Analysing image…
            </>
          ) : (
            <>
              <ImageUp size={16} className="text-gray-950" />
              Upload &amp; Analyse Image
            </>
          )}
        </button>
      </div>

      <div className="mx-4 mt-3 p-3 bg-gray-50 rounded-xl space-y-2.5">
        <div className="flex items-center gap-2">
          <BookOpen size={13} className="text-gray-400 shrink-0" />
          <input
            type="text"
            value={app.knowledgeSource}
            onChange={(e) => app.setKnowledgeSource(e.target.value)}
            placeholder="e.g. BABOK Guide, PMBOK, PMP..."
            className="flex-1 text-xs bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-400"
          />
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-500 flex items-center gap-1.5">
            <Timer size={13} className="text-gray-400" />
            Capture every
          </span>
          <div className="flex gap-1 flex-wrap justify-end">
            {INTERVAL_OPTIONS.map((sec) => (
              <button
                key={sec}
                onClick={() => handleIntervalChange(sec)}
                className={`px-2 py-0.5 rounded-lg text-xs font-medium transition-colors ${
                  app.captureIntervalSec === sec
                    ? "bg-gray-950 text-white"
                    : "bg-white border border-gray-200 text-gray-600 active:bg-gray-100"
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-between text-xs text-gray-500">
          <span>Last capture</span>
          <span className="font-medium text-gray-700">
            {app.lastCaptureTime ? app.lastCaptureTime.toLocaleTimeString() : "—"}
          </span>
        </div>
        <div className="flex justify-between text-xs text-gray-500">
          <span>Last result</span>
          <span className="font-medium text-gray-700">
            {app.lastResultTime ? app.lastResultTime.toLocaleTimeString() : "—"}
          </span>
        </div>
      </div>

      <p className="mx-4 mt-2 text-xs text-gray-400 text-center">
        Keep your phone steady and pointed at the question screen
      </p>

      {app.latestAnswer && (
        <div className="mx-4 mt-2 p-3 bg-gray-50 rounded-xl border border-gray-200">
          <p className="text-xs text-gray-500 font-medium mb-1">Latest Answer</p>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black text-gray-950">{app.latestAnswer.answer_letter}</span>
            <span className="text-xs text-gray-600 line-clamp-2">{app.latestAnswer.question_preview}</span>
          </div>
        </div>
      )}

      <div className="mx-4 mt-3 flex-1 min-h-0">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Event Log</p>
        <div className="bg-gray-50 rounded-xl overflow-y-auto max-h-36 p-2 space-y-1">
          {app.logs.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-2">No events yet</p>
          ) : (
            app.logs.map((log) => (
              <div key={log.id} className="flex items-start gap-2 text-xs">
                <span className="text-gray-400 shrink-0 pt-px">{log.timestamp}</span>
                <span className={logColors[log.type] ?? "text-gray-600"}>{log.message}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
