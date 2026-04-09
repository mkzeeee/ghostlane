import { io, Socket } from "socket.io-client";
import type { AnswerResult, SocketStatus } from "../types";

type AnswerCallback = (result: AnswerResult) => void;
type StatusCallback = (status: SocketStatus) => void;

let socket: Socket | null = null;
let onAnswerCallback: AnswerCallback | null = null;
let onStatusCallback: StatusCallback | null = null;

function getBackendUrl(): string {
  const base = import.meta.env.BASE_URL || "/";
  const origin = window.location.origin;
  return `${origin}/flask`;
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
