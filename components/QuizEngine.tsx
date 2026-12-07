"use client";

import React, { useState } from "react";
import { QuizLevel, Question } from "@/data/types";

interface QuizEngineProps {
  levels: QuizLevel[];
}

type UserResponse =
  | { type: "mcq"; selected: number }
  | { type: "multi"; selected: number[] }
  | { type: "fill"; text: string }
  | { type: "saq"; text: string };

interface EvaluatedItem {
  questionIndex: number;
  question: string;
  topic: string;
  userAnswerText: string;
  correctAnswerText: string;
  explanation: string;
  isCorrect: boolean;
  isSaqManual?: boolean;
  aiGraded?: boolean;
}

// Fisher-Yates Shuffle Helper
function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Shuffle options while keeping answer indices accurate
function prepareShuffledQuestions(rawQuestions: Question[]): Question[] {
  return rawQuestions.map((q) => {
    if (q.type === "mcq") {
      const indexed = q.options.map((opt, idx) => ({ opt, idx }));
      const shuffled = shuffleArray(indexed);
      const newAnswer = shuffled.findIndex((item) => item.idx === q.answer);
      return {
        ...q,
        options: shuffled.map((item) => item.opt),
        answer: newAnswer,
      };
    }

    if (q.type === "multi") {
      const indexed = q.options.map((opt, idx) => ({ opt, idx }));
      const shuffled = shuffleArray(indexed);
      const newAnswers = shuffled
        .map((item, newIdx) => (q.answer.includes(item.idx) ? newIdx : -1))
        .filter((idx) => idx !== -1);
      return {
        ...q,
        options: shuffled.map((item) => item.opt),
        answer: newAnswers,
      };
    }

    return q;
  });
}

export default function QuizEngine({ levels }: QuizEngineProps) {
  const [selectedLevelId, setSelectedLevelId] = useState<string>(
    levels[0]?.id || "",
  );
  const [studentName, setStudentName] = useState<string>("জয়");
  const [screen, setScreen] = useState<"start" | "quiz" | "result">("start");

  // Store shuffled questions for the active session
  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);

  // Current question input states
  const [selectedMcq, setSelectedMcq] = useState<number | null>(null);
  const [selectedMulti, setSelectedMulti] = useState<number[]>([]);
  const [fillInput, setFillInput] = useState<string>("");
  const [saqInput, setSaqInput] = useState<string>("");

  // Store all answers silently during the quiz
  const [responses, setResponses] = useState<Record<number, UserResponse>>({});
  const [evaluatedResults, setEvaluatedResults] = useState<EvaluatedItem[]>([]);

  const activeLevel = levels.find((l) => l.id === selectedLevelId) || levels[0];
  const currentQ = sessionQuestions[currentIndex];

  const loadSavedInputForIndex = (
    idx: number,
    savedMap: Record<number, UserResponse>,
  ) => {
    const saved = savedMap[idx];
    setSelectedMcq(saved?.type === "mcq" ? saved.selected : null);
    setSelectedMulti(saved?.type === "multi" ? saved.selected : []);
    setFillInput(saved?.type === "fill" ? saved.text : "");
    setSaqInput(saved?.type === "saq" ? saved.text : "");
  };

  const handleStart = () => {
    if (!activeLevel) return;
    // Shuffle options for every MCQ and Multi-select question on start
    const randomized = prepareShuffledQuestions(activeLevel.questions);
    setSessionQuestions(randomized);
    setCurrentIndex(0);
    setResponses({});
    setEvaluatedResults([]);
    loadSavedInputForIndex(0, {});
    setScreen("quiz");
  };

  const handleRestart = () => {
    setSessionQuestions([]);
    setResponses({});
    setEvaluatedResults([]);
    setCurrentIndex(0);
    setScreen("start");
  };

  const toggleMultiOption = (idx: number) => {
    setSelectedMulti((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx],
    );
  };

  const validateAndCaptureCurrent = (): UserResponse | null => {
    if (!currentQ) return null;

    if (currentQ.type === "mcq") {
      if (selectedMcq === null) {
        alert("আগে একটি অপশন বেছে নাও।");
        return null;
      }
      return { type: "mcq", selected: selectedMcq };
    }

    if (currentQ.type === "multi") {
      if (selectedMulti.length === 0) {
        alert("অন্তত একটি অপশন বেছে নাও।");
        return null;
      }
      return { type: "multi", selected: selectedMulti };
    }

    if (currentQ.type === "fill") {
      if (!fillInput.trim()) {
        alert("আগে শূন্যস্থানটি পূরণ করো।");
        return null;
      }
      return { type: "fill", text: fillInput.trim() };
    }

    if (currentQ.type === "saq") {
      if (!saqInput.trim()) {
        alert("আগে সংক্ষেপে উত্তরটি লেখো।");
        return null;
      }
      return { type: "saq", text: saqInput.trim() };
    }

    return null;
  };

  const handleNextOrFinish = async () => {
    const captured = validateAndCaptureCurrent();
    if (!captured) return;

    const updatedResponses = { ...responses, [currentIndex]: captured };
    setResponses(updatedResponses);

    if (currentIndex + 1 < sessionQuestions.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      loadSavedInputForIndex(nextIdx, updatedResponses);
    } else {
      await evaluateAllAnswers(updatedResponses);
    }
  };

  const handlePrevious = () => {
    if (currentIndex === 0) return;
    const prevIdx = currentIndex - 1;
    setCurrentIndex(prevIdx);
    loadSavedInputForIndex(prevIdx, responses);
  };

  const evaluateAllAnswers = async (
    finalResponses: Record<number, UserResponse>,
  ) => {
    setIsEvaluating(true);
    const results: EvaluatedItem[] = [];

    for (let i = 0; i < sessionQuestions.length; i++) {
      const q = sessionQuestions[i];
      const res = finalResponses[i];

      if (q.type === "mcq" && res?.type === "mcq") {
        const isCorrect = res.selected === q.answer;
        results.push({
          questionIndex: i,
          question: q.question,
          topic: q.topic,
          userAnswerText: q.options[res.selected],
          correctAnswerText: q.options[q.answer],
          explanation: q.explanation,
          isCorrect,
        });
      } else if (q.type === "multi" && res?.type === "multi") {
        const isCorrect =
          res.selected.length === q.answer.length &&
          res.selected.every((val) => q.answer.includes(val));
        results.push({
          questionIndex: i,
          question: q.question,
          topic: q.topic,
          userAnswerText: res.selected.map((idx) => q.options[idx]).join(", "),
          correctAnswerText: q.answer.map((idx) => q.options[idx]).join(", "),
          explanation: q.explanation,
          isCorrect,
        });
      } else if (q.type === "fill" && res?.type === "fill") {
        const isCorrect = q.acceptedAnswers.some(
          (ans) => res.text.toLowerCase() === ans.toLowerCase(),
        );
        results.push({
          questionIndex: i,
          question: q.question,
          topic: q.topic,
          userAnswerText: res.text,
          correctAnswerText: q.acceptedAnswers[0],
          explanation: q.explanation,
          isCorrect,
        });
      } else if (q.type === "saq" && res?.type === "saq") {
        try {
          const apiRes = await fetch("/api/grade-saq", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              question: q.question,
              modelAnswer: q.modelAnswer,
              userAnswer: res.text,
            }),
          });
          const data = await apiRes.json();

          if (data.fallback) {
            results.push({
              questionIndex: i,
              question: q.question,
              topic: q.topic,
              userAnswerText: res.text,
              correctAnswerText: q.modelAnswer,
              explanation: q.explanation,
              isCorrect: false,
              isSaqManual: true,
            });
          } else {
            results.push({
              questionIndex: i,
              question: q.question,
              topic: q.topic,
              userAnswerText: res.text,
              correctAnswerText: q.modelAnswer,
              explanation: data.feedback || q.explanation,
              isCorrect: Boolean(data.isCorrect),
              aiGraded: true,
            });
          }
        } catch {
          results.push({
            questionIndex: i,
            question: q.question,
            topic: q.topic,
            userAnswerText: res.text,
            correctAnswerText: q.modelAnswer,
            explanation: q.explanation,
            isCorrect: false,
            isSaqManual: true,
          });
        }
      }
    }

    setEvaluatedResults(results);
    setIsEvaluating(false);
    setScreen("result");
  };

  const toggleManualSaqGrade = (qIndex: number, markCorrect: boolean) => {
    setEvaluatedResults((prev) =>
      prev.map((item) =>
        item.questionIndex === qIndex
          ? { ...item, isCorrect: markCorrect, isSaqManual: false }
          : item,
      ),
    );
  };

  const score = evaluatedResults.filter((r) => r.isCorrect).length;
  const totalCount = sessionQuestions.length;
  const percent = totalCount > 0 ? Math.round((score / totalCount) * 100) : 0;

  const copySummary = () => {
    const text = `Electronics Assessment\nModule: ${activeLevel.title}\nCandidate: ${
      studentName.trim() || "জয়"
    }\nScore: ${score}/${totalCount} (${percent}%)`;
    navigator.clipboard
      .writeText(text)
      .then(() => alert("রেজাল্ট কপি হয়েছে।"));
  };

  return (
    <div className="w-full max-w-2xl bg-zinc-900/60 backdrop-blur-xl border border-zinc-800/90 rounded-xl sm:rounded-2xl shadow-[0_24px_80px_-15px_rgba(0,0,0,0.85)] overflow-hidden text-zinc-100">
      {/* Responsive Top Bar */}
      <div className="px-4 sm:px-8 py-4 sm:py-5 border-b border-zinc-800/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <span className="w-2 h-2 rounded-full bg-zinc-100 shrink-0"></span>
          <div className="min-w-0">
            <p className="text-[9px] sm:text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-500">
              Electronics Lab
            </p>
            <h1 className="text-xs sm:text-base font-medium text-zinc-100 tracking-tight truncate">
              {screen === "quiz"
                ? activeLevel?.title
                : "Assessment & Diagnostics"}
            </h1>
          </div>
        </div>
        {screen !== "start" && (
          <button
            onClick={handleRestart}
            disabled={isEvaluating}
            className="shrink-0 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          >
            Reset
          </button>
        )}
      </div>

      {/* Start Screen */}
      {screen === "start" && (
        <div className="p-5 sm:p-10">
          <div className="max-w-md mx-auto">
            <div className="mb-6 sm:mb-8">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-100 mb-2">
                অ্যাসেসমেন্ট শুরু করো
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                মডিউল এবং পরীক্ষার্থীর নাম নির্বাচন করে শুরু করো। প্রতিটি
                প্রশ্নের অপশন এলোমেলো (shuffled) থাকবে এবং সব উত্তর সাবমিট করার
                পর একদম শেষে ফলাফল দেখা যাবে।
              </p>
            </div>

            <div className="space-y-5 sm:space-y-6 mb-7 sm:mb-9">
              <div>
                <label className="block text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.15em] text-zinc-500 mb-2">
                  01 / Module Selection
                </label>
                <div className="relative">
                  <select
                    value={selectedLevelId}
                    onChange={(e) => setSelectedLevelId(e.target.value)}
                    className="w-full appearance-none pl-3.5 pr-9 py-3 text-xs sm:text-sm rounded-xl bg-zinc-950/90 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-zinc-600 transition-colors truncate"
                  >
                    {levels.map((lvl) => (
                      <option
                        key={lvl.id}
                        value={lvl.id}
                        className="bg-zinc-950 text-zinc-100"
                      >
                        {lvl.title} — {lvl.questions.length} Qs
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-[10px]">
                    ▼
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.15em] text-zinc-500 mb-2">
                  02 / Candidate
                </label>
                <div className="grid grid-cols-2 gap-2.5 mb-2.5">
                  {["জয়", "বিজয়"].map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setStudentName(name)}
                      className={`py-2.5 text-xs sm:text-sm rounded-xl border font-medium active:scale-[0.98] transition-all cursor-pointer ${
                        studentName === name
                          ? "bg-zinc-100 border-zinc-100 text-zinc-950"
                          : "bg-zinc-950/60 hover:bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="অথবা নাম লেখো..."
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-zinc-950/90 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
                />
              </div>
            </div>

            <button
              onClick={handleStart}
              className="w-full py-3.5 rounded-xl bg-zinc-100 hover:bg-white active:scale-[0.99] text-zinc-950 font-semibold text-xs sm:text-sm tracking-wide transition-all cursor-pointer"
            >
              Start Assessment →
            </button>
          </div>
        </div>
      )}

      {/* Quiz Screen */}
      {screen === "quiz" && currentQ && (
        <div className="p-4 sm:p-8">
          {/* Top Telemetry */}
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono text-zinc-500 mb-2.5 sm:mb-3">
            <span className="text-zinc-300 font-sans font-medium truncate max-w-[110px] sm:max-w-[160px]">
              {studentName.trim() || "জয়"}
            </span>
            <span>
              QUESTION {String(currentIndex + 1).padStart(2, "0")} /{" "}
              {String(totalCount).padStart(2, "0")}
            </span>
            <span className="text-zinc-400">EXAM MODE</span>
          </div>

          {/* Hairline Progress Bar */}
          <div className="w-full h-[2px] bg-zinc-800 overflow-hidden mb-5 sm:mb-8">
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
            <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-medium rounded-md bg-zinc-800/60 text-zinc-300 border border-zinc-800 break-words">
              {currentQ.topic}
            </span>
          </div>

          {/* Question */}
          <h3 className="text-base sm:text-xl font-medium text-zinc-100 mb-5 sm:mb-7 leading-relaxed tracking-tight break-words">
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
                    <span className="leading-snug break-words">{opt}</span>
                    <input
                      type="radio"
                      name="mcqOpt"
                      disabled={isEvaluating}
                      checked={isSelected}
                      onChange={() => setSelectedMcq(idx)}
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
                      className={`mt-0.5 sm:mt-0 w-4 h-4 rounded-[4px] border shrink-0 flex items-center justify-center text-[10px] transition-colors ${
                        isSelected
                          ? "bg-zinc-100 border-zinc-100 text-zinc-950 font-bold"
                          : "border-zinc-600"
                      }`}
                    >
                      {isSelected && "✓"}
                    </span>
                    <span className="leading-snug break-words">{opt}</span>
                    <input
                      type="checkbox"
                      disabled={isEvaluating}
                      checked={isSelected}
                      onChange={() => toggleMultiOption(idx)}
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
                onChange={(e) => setFillInput(e.target.value)}
                placeholder="তোমার উত্তর লেখো..."
                className="w-full px-3.5 sm:px-4 py-3 sm:py-3.5 text-xs sm:text-sm rounded-xl bg-zinc-950/90 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
              />
            )}

            {currentQ.type === "saq" && (
              <textarea
                rows={3}
                disabled={isEvaluating}
                value={saqInput}
                onChange={(e) => setSaqInput(e.target.value)}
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
                onClick={handlePrevious}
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
              onClick={handleNextOrFinish}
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
      )}

      {/* Result Screen */}
      {screen === "result" && (
        <div className="p-5 sm:p-10">
          <div className="text-center">
            <p className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500 mb-2">
              Assessment Summary
            </p>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-100 mb-1">
              {studentName.trim() || "জয়"}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mb-6">
              {activeLevel?.title}
            </p>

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
                onClick={copySummary}
                className="w-full sm:flex-1 px-4 py-3 text-xs font-medium rounded-xl bg-zinc-950 hover:bg-zinc-900 active:scale-[0.98] border border-zinc-800 text-zinc-300 transition-all cursor-pointer"
              >
                Copy Summary
              </button>
              <button
                onClick={handleRestart}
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
                        onClick={() =>
                          toggleManualSaqGrade(item.questionIndex, true)
                        }
                        className="flex-1 py-2 text-xs font-medium rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 cursor-pointer"
                      >
                        Mark Correct (+1)
                      </button>
                      <button
                        onClick={() =>
                          toggleManualSaqGrade(item.questionIndex, false)
                        }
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
      )}
    </div>
  );
}
