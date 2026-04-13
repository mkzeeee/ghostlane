import { Wifi, WifiOff, RefreshCw } from "lucide-react";
import type { SocketStatus } from "../types";

export function ConnectionBadge({ status }: { status: SocketStatus }) {
  const cfg: Record<SocketStatus, { label: string; Icon: typeof Wifi; color: string }> = {
    live: { label: "Live", Icon: Wifi, color: "text-green-600" },
    reconnecting: { label: "Reconnecting", Icon: RefreshCw, color: "text-yellow-500" },
    offline: { label: "Offline", Icon: WifiOff, color: "text-gray-400" },
  };
  const { label, Icon, color } = cfg[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${color}`}>
      <Icon size={12} className={status === "reconnecting" ? "animate-spin" : ""} />
      {label}
    </span>
  );
}
