import React, { createContext, useContext, useState, useCallback } from "react";
import type { AppState, TabName, CameraStatus, SocketStatus, AnswerResult, LogEntry } from "../types";

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [activeTab, setActiveTab] = useState<TabName>("camera");
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("idle");
  const [isRunning, setIsRunning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastCaptureTime, setLastCaptureTime] = useState<Date | null>(null);
  const [lastResultTime, setLastResultTime] = useState<Date | null>(null);
  const [latestAnswer, setLatestAnswer] = useState<AnswerResult | null>(null);
  const [socketStatus, setSocketStatus] = useState<SocketStatus>("offline");
  const [captureIntervalSec, setCaptureIntervalSec] = useState(30);
  const [knowledgeSource, setKnowledgeSource] = useState("BABOK Guide");
  const [questionCount, setQuestionCount] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  const addLog = useCallback((message: string, type: LogEntry["type"] = "info") => {
    const entry: LogEntry = {
      id: `${Date.now()}-${Math.random()}`,
      message,
      type,
      timestamp: new Date().toLocaleTimeString(),
    };
    setLogs((prev) => [entry, ...prev].slice(0, 30));
  }, []);

  const clearLogs = useCallback(() => setLogs([]), []);

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        cameraStatus,
        setCameraStatus,
        isRunning,
        setIsRunning,
        isProcessing,
        setIsProcessing,
        lastCaptureTime,
        setLastCaptureTime,
        lastResultTime,
        setLastResultTime,
        latestAnswer,
        setLatestAnswer,
        socketStatus,
        setSocketStatus,
        captureIntervalSec,
        setCaptureIntervalSec,
        knowledgeSource,
        setKnowledgeSource,
        questionCount,
        setQuestionCount,
        logs,
        addLog,
        clearLogs,
        cameraStream,
        setCameraStream,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
