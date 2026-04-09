import { useEffect, useCallback } from "react";
import { AppProvider, useApp } from "./context/AppContext";
import { BottomNav } from "./components/BottomNav";
import { CameraView } from "./components/CameraView";
import { AnswerView } from "./components/AnswerView";
import { initSocket } from "./services/socket";
import type { AnswerResult } from "./types";

function AppInner() {
  const app = useApp();

  const handleAnswer = useCallback(
    (result: AnswerResult) => {
      app.setLatestAnswer(result);
      app.setLastResultTime(new Date());
      if (app.activeTab === "camera") {
        app.addLog(
          `Answer received via socket: ${result.answer_letter} — ${result.question_preview}`,
          "success"
        );
      }
    },
    [app]
  );

  useEffect(() => {
    initSocket(handleAnswer, app.setSocketStatus);

    fetch("/flask/api/latest-answer")
      .then((r) => r.json())
      .then((data) => {
        if (data.result) {
          app.setLatestAnswer(data.result);
          app.setLastResultTime(new Date(data.result.processed_at));
        }
      })
      .catch(() => {});
  }, []);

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
