import { useEffect, useCallback, useRef } from "react";
import { AppProvider, useApp } from "./context/AppContext";
import { BottomNav } from "./components/BottomNav";
import { CameraView } from "./components/CameraView";
import { AnswerView } from "./components/AnswerView";
import { initSocket, updateCallbacks } from "./services/socket";
import type { AnswerResult } from "./types";

const POLL_INTERVAL_MS = 3000;

function AppInner() {
  const app = useApp();

  // Stable setters from context (these don't change)
  const { setLatestAnswer, setLastResultTime, setSocketStatus, addLog } = app;

  // Track latest processed_at in a ref to compare without triggering re-renders
  const latestProcessedAtRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    latestProcessedAtRef.current = app.latestAnswer?.processed_at;
  }, [app.latestAnswer]);

  // Stable answer handler using stable setters
  const handleAnswer = useCallback(
    (result: AnswerResult) => {
      setLatestAnswer(result);
      setLastResultTime(new Date());
      app.setQuestionCount((c) => c + 1);
      addLog(
        `Answer received: ${result.answer_letter} — ${result.question_preview}`,
        "success"
      );
    },
    [setLatestAnswer, setLastResultTime, addLog, app]
  );

  // Keep socket callbacks up to date every render so they never go stale
  useEffect(() => {
    updateCallbacks(handleAnswer, setSocketStatus);
  });

  // Initialize socket once on mount
  useEffect(() => {
    initSocket(handleAnswer, setSocketStatus);

    // Load current answer immediately on page open
    fetch("/flask/api/latest-answer")
      .then((r) => r.json())
      .then((data) => {
        if (data.result) {
          setLatestAnswer(data.result);
          setLastResultTime(new Date(data.result.processed_at));
          latestProcessedAtRef.current = data.result.processed_at;
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Polling fallback — runs every 3s when socket is not live
  // This ensures all devices update even if WebSocket is unreliable
  useEffect(() => {
    if (app.socketStatus === "live") return;

    const poll = async () => {
      try {
        const r = await fetch("/flask/api/latest-answer");
        const data = await r.json();
        if (
          data.result &&
          data.result.processed_at !== latestProcessedAtRef.current
        ) {
          setLatestAnswer(data.result);
          setLastResultTime(new Date(data.result.processed_at));
          latestProcessedAtRef.current = data.result.processed_at;
          addLog(
            `Answer received (poll): ${data.result.answer_letter} — ${data.result.question_preview}`,
            "success"
          );
        }
      } catch {
        // silently ignore poll errors
      }
    };

    const id = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [app.socketStatus, setLatestAnswer, setLastResultTime, addLog]);

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 max-w-md mx-auto">
      <main className="flex-1 overflow-y-auto pb-20">
        {app.activeTab === "camera" ? <CameraView /> : <AnswerView />}
      </main>
      <BottomNav />
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}

export default App;
