import { useState } from "react";
import { Wifi, WifiOff, RefreshCw, Clock, ChevronDown, ChevronUp } from "lucide-react";
import { useApp } from "../context/AppContext";
import type { SocketStatus } from "../types";

function ConnectionBadge({ status }: { status: SocketStatus }) {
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

function formatTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString();
}

export function AnswerView() {
  const { latestAnswer, socketStatus, questionCount } = useApp();
  const [questionExpanded, setQuestionExpanded] = useState(false);

  const letterColors: Record<string, string> = {
    A: "from-blue-500 to-blue-600",
    B: "from-emerald-500 to-emerald-600",
    C: "from-violet-500 to-violet-600",
    D: "from-amber-500 to-amber-600",
  };

  const gradientClass =
    latestAnswer?.answer_letter && letterColors[latestAnswer.answer_letter]
      ? letterColors[latestAnswer.answer_letter]
      : "from-indigo-500 to-indigo-600";

  const displayNumber = latestAnswer?.question_number
    ? latestAnswer.question_number
    : questionCount > 0
    ? String(questionCount)
    : null;

  return (
    <div className="flex flex-col h-full p-4 gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-gray-900">Answer</h1>
        <ConnectionBadge status={socketStatus} />
      </div>

      {!latestAnswer ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center px-6">
          <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center">
            <Clock size={32} className="text-gray-300" />
          </div>
          <div>
            <p className="text-gray-700 font-semibold text-lg">Waiting for answer...</p>
            <p className="text-gray-400 text-sm mt-1">
              Point another device at a question screen and tap Start on the Camera tab.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 flex-1">

          {displayNumber && (
            <div className="flex items-baseline gap-2">
              <span className="text-6xl font-black text-gray-900 leading-none">{displayNumber}</span>
              <span className="text-sm font-medium text-gray-400 pb-1">Question</span>
            </div>
          )}

          <div className={`rounded-2xl bg-gradient-to-br ${gradientClass} p-6 text-white shadow-lg`}>
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
                <span className="text-4xl font-black">{latestAnswer.answer_letter}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold uppercase tracking-widest text-white/70 mb-1">
                  Correct Answer
                </p>
                <p className="text-sm font-medium leading-snug">
                  {latestAnswer.correct_answer}
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={() => setQuestionExpanded((v) => !v)}
            className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm text-left w-full"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                Question
              </p>
              {questionExpanded
                ? <ChevronUp size={15} className="text-gray-400 flex-shrink-0" />
                : <ChevronDown size={15} className="text-gray-400 flex-shrink-0" />
              }
            </div>
            <p className={`text-gray-700 text-sm leading-relaxed ${questionExpanded ? "" : "line-clamp-3"}`}>
              {latestAnswer.question}
            </p>
          </button>

          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
              Choices
            </p>
            <div className="space-y-2">
              {latestAnswer.choices.map((choice, i) => {
                const letter = String.fromCharCode(65 + i);
                const isCorrect = letter === latestAnswer.answer_letter;
                return (
                  <div
                    key={i}
                    className={`flex items-start gap-3 p-2.5 rounded-xl text-sm transition-colors ${
                      isCorrect
                        ? "bg-green-50 border border-green-200"
                        : "bg-gray-50 border border-transparent"
                    }`}
                  >
                    <span
                      className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        isCorrect ? "bg-green-500 text-white" : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {letter}
                    </span>
                    <span className={isCorrect ? "text-green-800 font-medium" : "text-gray-600"}>
                      {choice}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {latestAnswer.explanation && (
            <div className="bg-amber-50 rounded-2xl border border-amber-100 p-4">
              <p className="text-xs font-semibold text-amber-600 uppercase tracking-wide mb-2">
                Explanation
              </p>
              <p className="text-amber-900 text-sm leading-relaxed">{latestAnswer.explanation}</p>
            </div>
          )}

          <div className="flex items-center justify-end gap-1 text-xs text-gray-400 pb-2">
            <Clock size={11} />
            <span>Processed {formatTime(latestAnswer.processed_at)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
