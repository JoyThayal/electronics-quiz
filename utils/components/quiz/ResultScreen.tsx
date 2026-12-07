import React from "react";
import { EvaluatedItem } from "@/utils/quizHelpers";

interface ResultScreenProps {
  studentName: string;
  levelTitle: string;
  score: number;
  totalCount: number;
  percent: number;
  evaluatedResults: EvaluatedItem[];
  onCopySummary: () => void;
  onRestart: () => void;
  onToggleManualSaq: (qIndex: number, markCorrect: boolean) => void;
}

export default function ResultScreen({
  studentName,
  levelTitle,
  score,
  totalCount,
  percent,
  evaluatedResults,
  onCopySummary,
  onRestart,
  onToggleManualSaq,
}: ResultScreenProps) {
  return (
    <div className="p-5 sm:p-10">
      <div className="text-center">
        <p className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500 mb-2">
          Assessment Summary · Saved
        </p>
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-100 mb-1">
          {studentName.trim() || "জয়"}
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400 mb-6">{levelTitle}</p>

        <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-6 sm:p-7 mb-6 max-w-xs mx-auto">
          <div className="text-4xl sm:text-5xl font-semibold font-mono text-zinc-100 tracking-tight mb-2">
            {score}
            <span className="text-xl sm:text-2xl font-normal text-zinc-600">
              /{totalCount}
            </span>
          </div>
          <div className="text-[11px] sm:text-xs font-mono uppercase tracking-wider text-zinc-400">
            {percent}% Accuracy
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 justify-center max-w-sm mx-auto mb-8">
          <button
            onClick={onCopySummary}
            className="w-full sm:flex-1 px-4 py-3 text-xs font-medium rounded-xl bg-zinc-950 hover:bg-zinc-900 active:scale-[0.98] border border-zinc-800 text-zinc-300 transition-all cursor-pointer"
          >
            Copy Summary
          </button>
          <button
            onClick={onRestart}
            className="w-full sm:flex-1 px-4 py-3 text-xs font-semibold rounded-xl bg-zinc-100 hover:bg-white active:scale-[0.98] text-zinc-950 transition-all cursor-pointer"
          >
            New Session
          </button>
        </div>
      </div>

      {/* Answer Sheet Breakdown */}
      <div className="border-t border-zinc-800/80 pt-6">
        <h3 className="text-xs font-mono uppercase tracking-[0.15em] text-zinc-400 mb-4">
          Answer Sheet Review ({evaluatedResults.length} Questions)
        </h3>

        <div className="space-y-3.5 max-h-[420px] overflow-y-auto pr-1">
          {evaluatedResults.map((item) => (
            <div
              key={item.questionIndex}
              className={`p-4 rounded-xl border text-xs sm:text-sm ${
                item.isSaqManual
                  ? "border-zinc-800 bg-zinc-950/80"
                  : item.isCorrect
                    ? "border-emerald-500/30 bg-emerald-500/[0.05]"
                    : "border-rose-500/30 bg-rose-500/[0.05]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-mono text-[11px] text-zinc-400">
                  Q{String(item.questionIndex + 1).padStart(2, "0")} ·{" "}
                  {item.topic}
                </span>
                {!item.isSaqManual && (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                      item.isCorrect
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-rose-500/20 text-rose-300"
                    }`}
                  >
                    {item.isCorrect ? "সঠিক" : "ভুল"}
                  </span>
                )}
              </div>

              <p className="font-medium text-zinc-100 mb-2.5 leading-snug">
                {item.question}
              </p>

              <div className="space-y-1 text-xs mb-2.5">
                <div className="text-zinc-300">
                  <span className="text-zinc-500">তোমার উত্তর:</span>{" "}
                  <span className="font-medium">{item.userAnswerText}</span>
                </div>
                {(!item.isCorrect || item.isSaqManual) && (
                  <div className="text-zinc-200">
                    <span className="text-zinc-500">সঠিক/আদর্শ উত্তর:</span>{" "}
                    <span className="font-semibold text-emerald-300">
                      {item.correctAnswerText}
                    </span>
                  </div>
                )}
              </div>

              <p className="text-zinc-400 text-xs leading-relaxed border-t border-zinc-800/70 pt-2">
                {item.explanation}
              </p>

              {item.isSaqManual && (
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => onToggleManualSaq(item.questionIndex, true)}
                    className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 cursor-pointer"
                  >
                    Mark Correct (+1)
                  </button>
                  <button
                    onClick={() => onToggleManualSaq(item.questionIndex, false)}
                    className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 cursor-pointer"
                  >
                    Mark Incorrect (0)
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
