import { io, Socket } from "socket.io-client";
import type { AnswerResult, SocketStatus } from "../types";

type AnswerCallback = (result: AnswerResult) => void;
type StatusCallback = (status: SocketStatus) => void;

let socket: Socket | null = null;
let onAnswerCallback: AnswerCallback | null = null;
let onStatusCallback: StatusCallback | null = null;

function getBackendUrl(): string {
  return `${window.location.origin}/flask`;
}

export function updateCallbacks(
  onAnswer: AnswerCallback,
  onStatus: StatusCallback
): void {
  onAnswerCallback = onAnswer;
  onStatusCallback = onStatus;
}

export function initSocket(
  onAnswer: AnswerCallback,
  onStatus: StatusCallback
): void {
  onAnswerCallback = onAnswer;
  onStatusCallback = onStatus;

  if (socket) {
    socket.disconnect();
    socket = null;
  }

  const backendUrl = getBackendUrl();

  socket = io(backendUrl, {
    path: "/flask/socket.io",
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  socket.on("connect", () => {
    onStatusCallback?.("live");
  });

  socket.on("disconnect", () => {
    onStatusCallback?.("reconnecting");
  });

  socket.on("connect_error", () => {
    onStatusCallback?.("reconnecting");
  });

  socket.on("reconnect", () => {
    onStatusCallback?.("live");
  });

  // Always calls the latest registered callback, not a stale closure
  socket.on("latest_answer_updated", (data: AnswerResult) => {
    onAnswerCallback?.(data);
  });
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function isSocketConnected(): boolean {
  return socket?.connected ?? false;
}
