import type { AppState } from "../types";

let captureIntervalId: ReturnType<typeof setInterval> | null = null;
let isCapturing = false;

function getApiUrl(path: string): string {
  return `/flask${path}`;
}

async function captureAndSend(
  videoEl: HTMLVideoElement,
  state: Pick<AppState, "setLastCaptureTime" | "setLastResultTime" | "setLatestAnswer" | "setIsProcessing" | "addLog" | "setCameraStatus">,
  knowledgeSource = "BABOK Guide"
): Promise<void> {
  if (isCapturing) {
    state.addLog("Skipping — previous capture still in progress", "warn");
    return;
  }

  // readyState < 2 means the video has no frame data yet — drawImage would throw
  // on WebKit/Safari with "The string did not match the expected pattern"
  if (videoEl.readyState < 2 || !videoEl.videoWidth || !videoEl.videoHeight) {
    state.addLog("Camera warming up — retrying in 2s", "warn");
    setTimeout(() => captureAndSend(videoEl, state, knowledgeSource), 2000);
    return;
  }

  isCapturing = true;
  state.setIsProcessing(true);

  try {
    const canvas = document.createElement("canvas");
    canvas.width = videoEl.videoWidth;
    canvas.height = videoEl.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not get canvas context");
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Canvas toBlob failed"))),
        "image/jpeg",
        0.92
      );
    });

    const formData = new FormData();
    formData.append("image", blob, "capture.jpg");
    formData.append("knowledge_source", knowledgeSource);

    state.setLastCaptureTime(new Date());
    state.addLog("Capture sent to server", "info");

    const response = await fetch(getApiUrl("/api/process-frame"), {
      method: "POST",
      body: formData,
    });

    let data: Record<string, unknown>;
    try {
      data = await response.json();
    } catch {
      throw new Error(`Server returned non-JSON response (status ${response.status}) — is the backend running?`);
    }

    if (!response.ok) {
      throw new Error((data.error as string) || `Server error ${response.status}`);
    }

    if (data.result) {
      state.setLatestAnswer(data.result);
      state.setLastResultTime(new Date());
      state.addLog(`Answer received: ${data.result.answer_letter} — ${data.result.question_preview}`, "success");
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    state.addLog(`Error: ${msg}`, "error");
    if (msg.toLowerCase().includes("camera") || msg.toLowerCase().includes("video")) {
      state.setCameraStatus("error");
    }
  } finally {
    isCapturing = false;
    state.setIsProcessing(false);
  }
}

export function startCaptureLoop(
  videoEl: HTMLVideoElement,
  state: Pick<AppState, "setLastCaptureTime" | "setLastResultTime" | "setLatestAnswer" | "setIsProcessing" | "addLog" | "setCameraStatus">,
  intervalMs = 30000,
  knowledgeSource = "BABOK Guide"
): void {
  stopCaptureLoop();

  captureAndSend(videoEl, state, knowledgeSource);

  captureIntervalId = setInterval(() => {
    captureAndSend(videoEl, state, knowledgeSource);
  }, intervalMs);
}

export function stopCaptureLoop(): void {
  if (captureIntervalId !== null) {
    clearInterval(captureIntervalId);
    captureIntervalId = null;
  }
  isCapturing = false;
}

export async function enableCamera(
  videoEl: HTMLVideoElement,
  state: Pick<AppState, "setCameraStatus" | "setCameraStream" | "addLog">
): Promise<boolean> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });

    videoEl.srcObject = stream;
    await videoEl.play();

    state.setCameraStream(stream);
    state.setCameraStatus("idle");
    state.addLog("Camera enabled", "success");
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    if (msg.includes("Permission denied") || msg.includes("NotAllowed")) {
      state.addLog("Camera permission denied", "error");
      state.setCameraStatus("camera-off");
    } else if (msg.includes("NotFound") || msg.includes("DevicesNotFound")) {
      state.addLog("No camera found on this device", "error");
      state.setCameraStatus("error");
    } else {
      state.addLog(`Camera error: ${msg}`, "error");
      state.setCameraStatus("error");
    }
    return false;
  }
}

export function stopCamera(
  videoEl: HTMLVideoElement,
  state: Pick<AppState, "setCameraStatus" | "setCameraStream" | "addLog">
): void {
  stopCaptureLoop();

  const stream = videoEl.srcObject as MediaStream | null;
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    videoEl.srcObject = null;
  }

  state.setCameraStream(null);
  state.setCameraStatus("idle");
  state.addLog("Camera stopped", "info");
}
