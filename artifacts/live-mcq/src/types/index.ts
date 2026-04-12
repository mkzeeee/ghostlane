export interface AnswerResult {
  question_number: string | null;
  question_type: "single" | "multiple";
  num_correct: number | null;
  question: string;
  question_preview: string;
  choices: string[];
  correct_answer: string;
  correct_answers: string[];
  answer_letter: string;
  correct_answer_letters: string[];
  explanation: string;
  processed_at: string;
}

export type TabName = "camera" | "answer";

export type CameraStatus = "idle" | "running" | "camera-off" | "error";

export type SocketStatus = "live" | "reconnecting" | "offline";

export interface LogEntry {
  id: string;
  message: string;
  type: "info" | "success" | "error" | "warn";
  timestamp: string;
}

export interface AppState {
  activeTab: TabName;
  setActiveTab: (tab: TabName) => void;

  cameraStatus: CameraStatus;
  setCameraStatus: (status: CameraStatus) => void;

  isRunning: boolean;
  setIsRunning: (running: boolean) => void;

  isProcessing: boolean;
  setIsProcessing: (processing: boolean) => void;

  lastCaptureTime: Date | null;
  setLastCaptureTime: (time: Date | null) => void;

  lastResultTime: Date | null;
  setLastResultTime: (time: Date | null) => void;

  latestAnswer: AnswerResult | null;
  setLatestAnswer: (answer: AnswerResult | null) => void;

  socketStatus: SocketStatus;
  setSocketStatus: (status: SocketStatus) => void;

  captureIntervalSec: number;
  setCaptureIntervalSec: (sec: number) => void;

  knowledgeSource: string;
  setKnowledgeSource: (source: string) => void;

  questionCount: number;
  setQuestionCount: (count: number | ((prev: number) => number)) => void;

  logs: LogEntry[];
  addLog: (message: string, type?: LogEntry["type"]) => void;
  clearLogs: () => void;

  cameraStream: MediaStream | null;
  setCameraStream: (stream: MediaStream | null) => void;
}
