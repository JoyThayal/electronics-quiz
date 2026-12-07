import React from "react";
import { Question } from "@/data/types";

interface QuizScreenProps {
  studentName: string;
  currentIndex: number;
  totalCount: number;
  currentQ: Question;
  isEvaluating: boolean;
  selectedMcq: number | null;
  onSelectMcq: (idx: number) => void;
  selectedMulti: number[];
  onToggleMulti: (idx: number) => void;
  fillInput: string;
  onChangeFill: (val: string) => void;
  saqInput: string;
  onChangeSaq: (val: string) => void;
  onPrevious: () => void;
  onNextOrFinish: () => void;
}

export default function QuizScreen({
  studentName,
  currentIndex,
  totalCount,
  currentQ,
  isEvaluating,
  selectedMcq,
  onSelectMcq,
  selectedMulti,
  onToggleMulti,
  fillInput,
  onChangeFill,
  saqInput,
  onChangeSaq,
  onPrevious,
  onNextOrFinish,
}: QuizScreenProps) {
  return (
    <div className="p-4 sm:p-8">
      {/* Top Telemetry */}
      <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono text-zinc-500 mb-2.5 sm:mb-3">
        <span className="text-zinc-300 font-sans font-medium truncate max-w-27.5 sm:max-w-40">
          {studentName.trim() || "জয়"}
        </span>
        <span>
          QUESTION {String(currentIndex + 1).padStart(2, "0")} /{" "}
          {String(totalCount).padStart(2, "0")}
        </span>
        <span className="text-zinc-400">EXAM MODE</span>
      </div>

      {/* Hairline Progress Bar */}
      <div className="w-full h-0.5 bg-zinc-800 overflow-hidden mb-5 sm:mb-8">
        <div
          className="h-full bg-zinc-100 transition-all duration-500 ease-out"
          style={{
            width: `${((currentIndex + 1) / totalCount) * 100}%`,
          }}
        />
      </div>

      {/* Minimal Metadata Tags */}
      <div className="mb-3.5 sm:mb-4 flex flex-wrap items-center gap-1.5 sm:gap-2">
        <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-mono uppercase tracking-wider rounded-md bg-zinc-950 text-zinc-400 border border-zinc-800">
          {currentQ.type === "mcq" && "Single Choice"}
          {currentQ.type === "multi" && "Multi Select"}
          {currentQ.type === "fill" && "Fill Blank"}
          {currentQ.type === "saq" && "Short Answer"}
        </span>
        <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-medium rounded-md bg-zinc-800/60 text-zinc-300 border border-zinc-800 wrap-break-word">
          {currentQ.topic}
        </span>
      </div>

      {/* Question */}
      <h3 className="text-base sm:text-xl font-medium text-zinc-100 mb-5 sm:mb-7 leading-relaxed tracking-tight wrap-break-word">
        {currentQ.question}
      </h3>

      {/* Options / Inputs */}
      <div className="space-y-2 sm:space-y-2.5 mb-6 sm:mb-7">
        {currentQ.type === "mcq" &&
          currentQ.options.map((opt, idx) => {
            const isSelected = selectedMcq === idx;
            return (
              <label
                key={idx}
                className={`flex items-start sm:items-center gap-3 sm:gap-3.5 p-3.5 sm:p-4 rounded-xl border text-xs sm:text-sm cursor-pointer active:scale-[0.99] transition-all ${
                  isSelected
                    ? "bg-zinc-800/80 border-zinc-500 text-zinc-100"
                    : "bg-zinc-950/60 border-zinc-800/90 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900/60"
                }`}
              >
                <span
                  className={`mt-0.5 sm:mt-0 w-4 h-4 rounded-full border shrink-0 flex items-center justify-center transition-colors ${
                    isSelected ? "border-zinc-100" : "border-zinc-600"
                  }`}
                >
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-zinc-100" />
                  )}
                </span>
                <span className="leading-snug wrap-break-word">{opt}</span>
                <input
                  type="radio"
                  name="mcqOpt"
                  disabled={isEvaluating}
                  checked={isSelected}
                  onChange={() => onSelectMcq(idx)}
                  className="sr-only"
                />
              </label>
            );
          })}

        {currentQ.type === "multi" &&
          currentQ.options.map((opt, idx) => {
            const isSelected = selectedMulti.includes(idx);
            return (
              <label
                key={idx}
                className={`flex items-start sm:items-center gap-3 sm:gap-3.5 p-3.5 sm:p-4 rounded-xl border text-xs sm:text-sm cursor-pointer active:scale-[0.99] transition-all ${
                  isSelected
                    ? "bg-zinc-800/80 border-zinc-500 text-zinc-100"
                    : "bg-zinc-950/60 border-zinc-800/90 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900/60"
                }`}
              >
                <span
                  className={`mt-0.5 sm:mt-0 w-4 h-4 rounded-sm border shrink-0 flex items-center justify-center text-[10px] transition-colors ${
                    isSelected
                      ? "bg-zinc-100 border-zinc-100 text-zinc-950 font-bold"
                      : "border-zinc-600"
                  }`}
                >
                  {isSelected && "✓"}
                </span>
                <span className="leading-snug wrap-break-word">{opt}</span>
                <input
                  type="checkbox"
                  disabled={isEvaluating}
                  checked={isSelected}
                  onChange={() => onToggleMulti(idx)}
                  className="sr-only"
                />
              </label>
            );
          })}

        {currentQ.type === "fill" && (
          <input
            type="text"
            disabled={isEvaluating}
            value={fillInput}
            onChange={(e) => onChangeFill(e.target.value)}
            placeholder="তোমার উত্তর লেখো..."
            className="w-full px-3.5 sm:px-4 py-3 sm:py-3.5 text-xs sm:text-sm rounded-xl bg-zinc-950/90 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
          />
        )}

        {currentQ.type === "saq" && (
          <textarea
            rows={3}
            disabled={isEvaluating}
            value={saqInput}
            onChange={(e) => onChangeSaq(e.target.value)}
            placeholder="সংক্ষেপে উত্তরটি লেখো (বাংলা বা English-এ লিখতে পারো)..."
            className="w-full px-3.5 sm:px-4 py-3 sm:py-3.5 text-xs sm:text-sm rounded-xl bg-zinc-950/90 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
          />
        )}
      </div>

      {/* Navigation Footer */}
      <div className="flex items-center justify-between gap-3">
        {currentIndex > 0 ? (
          <button
            type="button"
            onClick={onPrevious}
            disabled={isEvaluating}
            className="px-4 py-3 sm:py-2.5 text-xs sm:text-sm rounded-xl bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-300 font-medium transition-all cursor-pointer disabled:opacity-50"
          >
            ← Previous
          </button>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={onNextOrFinish}
          disabled={isEvaluating}
          className="px-6 py-3 sm:py-2.5 text-xs sm:text-sm rounded-xl bg-zinc-100 hover:bg-white disabled:opacity-60 active:scale-[0.99] text-zinc-950 font-semibold transition-all cursor-pointer"
        >
          {isEvaluating
            ? "খাতা মূল্যায়ন হচ্ছে..."
            : currentIndex + 1 < totalCount
              ? "Save & Next →"
              : "Finish & View Result ✓"}
        </button>
      </div>
    </div>
  );
}
