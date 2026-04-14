import { useState, useEffect, useRef } from "react";
import { Clock, ChevronDown, ChevronUp } from "lucide-react";
import { useApp } from "../context/AppContext";
import type { AnswerResult } from "../types";

function formatTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString();
}

const LETTER_COLORS: Record<string, { bg: string; text: string }> = {
  A: { bg: "bg-red-500",     text: "text-white" },
  B: { bg: "bg-emerald-500", text: "text-white" },
  C: { bg: "bg-violet-500",  text: "text-white" },
  D: { bg: "bg-amber-500",   text: "text-white" },
  E: { bg: "bg-rose-500",    text: "text-white" },
  F: { bg: "bg-blue-500",    text: "text-white" },
  G: { bg: "bg-cyan-500",    text: "text-white" },
  H: { bg: "bg-orange-500",  text: "text-white" },
  I: { bg: "bg-indigo-500",  text: "text-white" },
  J: { bg: "bg-teal-500",    text: "text-white" },
};

const GRADIENT_COLORS: Record<string, string> = {
  A: "from-red-500 to-red-600",
  B: "from-emerald-500 to-emerald-600",
  C: "from-violet-500 to-violet-600",
  D: "from-amber-500 to-amber-600",
  E: "from-rose-500 to-rose-600",
  F: "from-blue-500 to-blue-600",
  G: "from-cyan-500 to-cyan-600",
  H: "from-orange-500 to-orange-600",
  I: "from-indigo-500 to-indigo-600",
  J: "from-teal-500 to-teal-600",
};

function SingleAnswerCard({ answer }: { answer: AnswerResult }) {
  const gradientClass = GRADIENT_COLORS[answer.answer_letter] ?? "from-indigo-500 to-indigo-600";
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${gradientClass} p-6 text-white shadow-lg`}>
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
          <span className="text-4xl font-black">{answer.answer_letter}</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-white/70 mb-1">
            Correct Answer
          </p>
          <p className="text-sm font-medium leading-snug">{answer.correct_answer}</p>
        </div>
      </div>
    </div>
  );
}

function MultipleAnswerCard({ answer }: { answer: AnswerResult }) {
  const correctSet = new Set(answer.correct_answer_letters);
  const numCorrect = answer.num_correct ?? answer.correct_answer_letters.length;

  return (
    <div className="rounded-2xl bg-gray-900 p-5 shadow-lg">
      <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">
        Select {numCorrect} correct answer{numCorrect !== 1 ? "s" : ""}
      </p>
      <div className="flex gap-2 mt-3 flex-wrap">
        {answer.choices.map((_, i) => {
          const letter = String.fromCharCode(65 + i);
          const isCorrect = correctSet.has(letter);
          const colors = LETTER_COLORS[letter];
          return (
            <div
              key={letter}
              className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl font-black transition-all ${
                isCorrect
                  ? `${colors?.bg ?? "bg-indigo-500"} ${colors?.text ?? "text-white"} shadow-md scale-110`
                  : "bg-gray-700 text-gray-500"
              }`}
            >
              {letter}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex gap-1.5 flex-wrap">
        {answer.correct_answer_letters.map((letter) => {
          const colors = LETTER_COLORS[letter];
          return (
            <span
              key={letter}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${colors?.bg ?? "bg-indigo-500"} ${colors?.text ?? "text-white"}`}
            >
              {letter} — {answer.choices[letter.charCodeAt(0) - 65]}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function parseQuestionNumber(raw: string | null, fallback: number): { num: string; total: string | null } | null {
  if (raw) {
    const match = raw.match(/^(\d+)\s*(?:of|\/)\s*(\d+)$/i);
    if (match) return { num: match[1], total: match[2] };
    const single = raw.match(/^[Qq]?(\d+)$/);
    if (single) return { num: single[1], total: null };
  }
  if (fallback > 0) return { num: String(fallback), total: null };
  return null;
}

export function AnswerView() {
  const { latestAnswer, questionCount } = useApp();
  const [questionExpanded, setQuestionExpanded] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);
  const [displayedAnswer, setDisplayedAnswer] = useState<AnswerResult | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!latestAnswer) return;
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    setIsFlashing(true);
    flashTimerRef.current = setTimeout(() => {
      setDisplayedAnswer(latestAnswer);
      setIsFlashing(false);
    }, 1500);
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestAnswer?.processed_at]);

  const qNum = parseQuestionNumber(displayedAnswer?.question_number ?? null, questionCount);
  const isMultiple = displayedAnswer?.question_type === "multiple";

  return (
    <div className="flex flex-col h-full p-4 gap-4">
      {isFlashing && (
        <div className="fixed inset-0 z-50 bg-red-500 pointer-events-none" />
      )}
      {!displayedAnswer ? (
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

          {qNum && (
            <div className="flex items-baseline gap-1.5">
              <span className="text-7xl font-black text-gray-900 leading-none tracking-tight">{qNum.num}</span>
              {qNum.total && (
                <span className="text-base font-semibold text-gray-400 pb-1">/ {qNum.total}</span>
              )}
            </div>
          )}

          {isMultiple
            ? <MultipleAnswerCard answer={displayedAnswer} />
            : <SingleAnswerCard answer={displayedAnswer} />
          }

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
              {displayedAnswer.question}
            </p>
          </button>

          <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
              Choices
            </p>
            <div className="space-y-2">
              {displayedAnswer.choices.map((choice, i) => {
                const letter = String.fromCharCode(65 + i);
                const isCorrect = displayedAnswer.correct_answer_letters.includes(letter);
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

          {displayedAnswer.explanation && (
            <div className="bg-amber-50 rounded-2xl border border-amber-100 p-4">
              <p className="text-xs font-semibold text-amber-600 uppercase tracking-wide mb-2">
                Explanation
              </p>
              <p className="text-amber-900 text-sm leading-relaxed">{displayedAnswer.explanation}</p>
            </div>
          )}

          <div className="flex items-center justify-end gap-1 text-xs text-gray-400 pb-2">
            <Clock size={11} />
            <span>Processed {formatTime(displayedAnswer.processed_at)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
