import { Camera, BookOpen } from "lucide-react";
import { useApp } from "../context/AppContext";
import type { TabName } from "../types";

const TABS: { id: TabName; label: string; Icon: typeof Camera }[] = [
  { id: "camera", label: "Camera", Icon: Camera },
  { id: "answer", label: "Answer", Icon: BookOpen },
];

export function BottomNav() {
  const { activeTab, setActiveTab } = useApp();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 safe-area-pb">
      <div className="flex">
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex-1 flex flex-col items-center justify-center py-5 gap-1.5 transition-colors select-none active:bg-gray-100 ${
                active
                  ? "text-indigo-600"
                  : "text-gray-400 hover:text-gray-600"
              }`}
            >
              <Icon
                size={22}
                strokeWidth={active ? 2.5 : 1.8}
                className="transition-transform duration-150"
                style={{ transform: active ? "scale(1.1)" : "scale(1)" }}
              />
              <span className={`text-xs font-medium ${active ? "font-semibold" : ""}`}>
                {label}
              </span>
              {active && (
                <span className="absolute bottom-0 h-0.5 w-10 bg-indigo-600 rounded-t-full" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
