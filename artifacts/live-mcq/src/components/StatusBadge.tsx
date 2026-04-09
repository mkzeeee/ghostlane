import type { CameraStatus } from "../types";

const CONFIG: Record<CameraStatus, { label: string; color: string }> = {
  idle: { label: "Idle", color: "bg-gray-100 text-gray-600" },
  running: { label: "Running", color: "bg-green-100 text-green-700" },
  "camera-off": { label: "Camera Off", color: "bg-yellow-100 text-yellow-700" },
  error: { label: "Error", color: "bg-red-100 text-red-600" },
};

export function StatusBadge({ status }: { status: CameraStatus }) {
  const { label, color } = CONFIG[status];
  const isRunning = status === "running";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${color}`}
    >
      <span
        className={`w-2 h-2 rounded-full ${
          isRunning ? "bg-green-500 animate-pulse" : "bg-current opacity-60"
        }`}
      />
      {label}
    </span>
  );
}
