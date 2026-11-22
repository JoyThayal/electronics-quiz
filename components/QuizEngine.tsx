"use client";

import React, { useState } from "react";
import { QuizLevel } from "@/data/types";

interface QuizEngineProps {
  levels: QuizLevel[];
}

export default function QuizEngine({ levels }: QuizEngineProps) {
  const [selectedLevelId, setSelectedLevelId] = useState<string>(
    levels[0]?.id || "",
  );
  const [studentName, setStudentName] = useState<string>("জয়");
  const [screen, setScreen] = useState<"start" | "quiz" | "result">("start");

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [answered, setAnswered] = useState<boolean>(false);
  const [isGrading, setIsGrading] = useState<boolean>(false);

  const [selectedMcq, setSelectedMcq] = useState<number | null>(null);
  const [selectedMulti, setSelectedMulti] = useState<number[]>([]);
  const [fillInput, setFillInput] = useState<string>("");
  const [saqInput, setSaqInput] = useState<string>("");
  const [feedback, setFeedback] = useState<{
    isCorrect?: boolean;
    correctText?: string;
    explanation: string;
    isSaqManual?: boolean;
    modelAnswer?: string;
    aiGraded?: boolean;
  } | null>(null);

  const activeLevel = levels.find((l) => l.id === selectedLevelId) || levels[0];
  const questions = activeLevel?.questions || [];
  const currentQ = questions[currentIndex];

  const resetQuestionState = () => {
    setAnswered(false);
    setIsGrading(false);
    setSelectedMcq(null);
    setSelectedMulti([]);
    setFillInput("");
    setSaqInput("");
    setFeedback(null);
  };

  const handleStart = () => {
    if (!activeLevel) return;
    setCurrentIndex(0);
    setScore(0);
    resetQuestionState();
    setScreen("quiz");
  };

  const handleRestart = () => {
    resetQuestionState();
    setScreen("start");
  };

  const toggleMultiOption = (idx: number) => {
    if (answered) return;
    setSelectedMulti((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx],
    );
  };

  const handleSubmit = async () => {
    if (answered || isGrading || !currentQ) return;

    if (currentQ.type === "mcq") {
      if (selectedMcq === null) return alert("আগে একটি অপশন বেছে নাও।");
      const isCorrect = selectedMcq === currentQ.answer;
      if (isCorrect) setScore((s) => s + 1);
      setFeedback({
        isCorrect,
        correctText: currentQ.options[currentQ.answer],
        explanation: currentQ.explanation,
      });
      setAnswered(true);
    } else if (currentQ.type === "multi") {
      if (selectedMulti.length === 0) return alert("অন্তত একটি অপশন বেছে নাও।");
      const isCorrect =
        selectedMulti.length === currentQ.answer.length &&
        selectedMulti.every((val) => currentQ.answer.includes(val));
      if (isCorrect) setScore((s) => s + 1);
      setFeedback({
        isCorrect,
        correctText: currentQ.answer.map((i) => currentQ.options[i]).join(", "),
        explanation: currentQ.explanation,
      });
      setAnswered(true);
    } else if (currentQ.type === "fill") {
      const val = fillInput.trim().toLowerCase();
      if (!val) return alert("আগে শূন্যস্থানটি পূরণ করো।");
      const isCorrect = currentQ.acceptedAnswers.some(
        (ans) => val === ans.toLowerCase(),
      );
      if (isCorrect) setScore((s) => s + 1);
      setFeedback({
        isCorrect,
        correctText: currentQ.acceptedAnswers[0],
        explanation: currentQ.explanation,
      });
      setAnswered(true);
    } else if (currentQ.type === "saq") {
      if (!saqInput.trim()) return alert("আগে সংক্ষেপে উত্তরটি লেখো।");
      setIsGrading(true);

      try {
        const res = await fetch("/api/grade-saq", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: currentQ.question,
            modelAnswer: currentQ.modelAnswer,
            userAnswer: saqInput.trim(),
          }),
        });
        const data = await res.json();

        if (data.fallback) {
          setFeedback({
            isSaqManual: true,
            modelAnswer: currentQ.modelAnswer,
            explanation: currentQ.explanation,
          });
        } else {
          if (data.isCorrect) setScore((s) => s + 1);
          setFeedback({
            isCorrect: data.isCorrect,
            correctText: currentQ.modelAnswer,
            explanation: data.feedback,
            aiGraded: true,
          });
        }
      } catch {
        setFeedback({
          isSaqManual: true,
          modelAnswer: currentQ.modelAnswer,
          explanation: currentQ.explanation,
        });
      } finally {
        setIsGrading(false);
        setAnswered(true);
      }
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      resetQuestionState();
    } else {
      setScreen("result");
    }
  };

  const handleSaqGrade = (correct: boolean) => {
    if (correct) setScore((s) => s + 1);
    handleNext();
  };

  const copySummary = () => {
    const percent = Math.round((score / questions.length) * 100);
    const text = `Electronics Assessment\nModule: ${activeLevel.title}\nCandidate: ${
      studentName.trim() || "জয়"
    }\nScore: ${score}/${questions.length} (${percent}%)`;
    navigator.clipboard.writeText(text).then(() => alert("রেজাল্ট কপি হয়েছে।"));
  };

  const percent =
    questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;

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
            className="shrink-0 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 active:scale-95 transition-all cursor-pointer"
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
                মডিউল এবং পরীক্ষার্থীর নাম নির্বাচন করে শুরু করো। প্রতিটি মডিউলে
                সিঙ্গেল চয়েস, মাল্টিপল সিলেক্ট, শূন্যস্থান এবং AI-যাচাইকৃত
                সংক্ষিপ্ত প্রশ্ন রয়েছে।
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
                  {["জয়", "বিজয়"].map((name) => (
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
            <span className="text-zinc-300 font-sans font-medium truncate max-w-[100px] sm:max-w-[160px]">
              {studentName.trim() || "জয়"}
            </span>
            <span>
              {String(currentIndex + 1).padStart(2, "0")} /{" "}
              {String(questions.length).padStart(2, "0")}
            </span>
            <span className="text-zinc-300">
              SCORE {String(score).padStart(2, "0")}
            </span>
          </div>

          {/* Hairline Progress Bar */}
          <div className="w-full h-[2px] bg-zinc-800 overflow-hidden mb-5 sm:mb-8">
            <div
              className="h-full bg-zinc-100 transition-all duration-500 ease-out"
              style={{
                width: `${((currentIndex + 1) / questions.length) * 100}%`,
              }}
            />
          </div>

          {/* Minimal Metadata Tags */}
          <div className="mb-3.5 sm:mb-4 flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-mono uppercase tracking-wider rounded-md bg-zinc-950 text-zinc-400 border border-zinc-800">
              {currentQ.type === "mcq" && "Single Choice"}
              {currentQ.type === "multi" && "Multi Select"}
              {currentQ.type === "fill" && "Fill Blank"}
              {currentQ.type === "saq" && "Short Answer · AI"}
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
                      disabled={answered}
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
                      disabled={answered}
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
                disabled={answered}
                value={fillInput}
                onChange={(e) => setFillInput(e.target.value)}
                placeholder="তোমার উত্তর লেখো..."
                className="w-full px-3.5 sm:px-4 py-3 sm:py-3.5 text-xs sm:text-sm rounded-xl bg-zinc-950/90 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
              />
            )}

            {currentQ.type === "saq" && (
              <textarea
                rows={3}
                disabled={answered || isGrading}
                value={saqInput}
                onChange={(e) => setSaqInput(e.target.value)}
                placeholder="সংক্ষেপে উত্তরটি লেখো (বাংলা বা English-এ লিখতে পারো)..."
                className="w-full px-3.5 sm:px-4 py-3 sm:py-3.5 text-xs sm:text-sm rounded-xl bg-zinc-950/90 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
              />
            )}
          </div>

          {/* Minimal Feedback Drawer */}
          {feedback && (
            <div
              className={`p-3.5 sm:p-5 rounded-xl border mb-6 sm:mb-7 text-xs sm:text-sm leading-relaxed ${
                feedback.isSaqManual
                  ? "border-zinc-800 bg-zinc-950/90 text-zinc-200"
                  : feedback.isCorrect
                    ? "border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-200"
                    : "border-rose-500/30 bg-rose-500/[0.06] text-rose-200"
              }`}
            >
              {feedback.isSaqManual ? (
                <>
                  <div className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-zinc-500 mb-1.5">
                    Reference Answer
                  </div>
                  <div className="font-medium text-zinc-100 mb-2">
                    {feedback.modelAnswer}
                  </div>
                  <div className="text-zinc-400 text-xs mb-4 leading-relaxed">
                    {feedback.explanation}
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-2.5">
                    <button
                      onClick={() => handleSaqGrade(true)}
                      className="w-full sm:flex-1 py-2.5 text-xs font-medium rounded-lg bg-zinc-100 hover:bg-white active:scale-[0.98] text-zinc-950 transition-all cursor-pointer"
                    >
                      Mark Correct (+1)
                    </button>
                    <button
                      onClick={() => handleSaqGrade(false)}
                      className="w-full sm:flex-1 py-2.5 text-xs font-medium rounded-lg bg-zinc-900 hover:bg-zinc-800 active:scale-[0.98] text-zinc-300 border border-zinc-800 transition-all cursor-pointer"
                    >
                      Mark Incorrect (0)
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-medium">
                      {feedback.isCorrect ? "সঠিক উত্তর" : "ভুল উত্তর"}
                    </span>
                    {feedback.aiGraded && (
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-zinc-900/80 text-zinc-400 border border-zinc-800">
                        AI Verified
                      </span>
                    )}
                  </div>
                  {!feedback.isCorrect && (
                    <div className="mb-1.5 text-xs text-zinc-300">
                      আদর্শ উত্তর:{" "}
                      <span className="font-semibold text-zinc-100">
                        {feedback.correctText}
                      </span>
                    </div>
                  )}
                  <div className="text-zinc-400 text-xs leading-relaxed">
                    {feedback.explanation}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Responsive Action Footer */}
          <div className="flex justify-end">
            {!answered ? (
              <button
                onClick={handleSubmit}
                disabled={isGrading}
                className="w-full sm:w-auto px-6 py-3 sm:py-2.5 text-xs sm:text-sm rounded-xl bg-zinc-100 hover:bg-white disabled:opacity-60 active:scale-[0.99] text-zinc-950 font-medium transition-all cursor-pointer"
              >
                {isGrading ? "AI উত্তর যাচাই করছে..." : "Submit Answer"}
              </button>
            ) : (
              !feedback?.isSaqManual && (
                <button
                  onClick={handleNext}
                  className="w-full sm:w-auto px-6 py-3 sm:py-2.5 text-xs sm:text-sm rounded-xl bg-zinc-100 hover:bg-white active:scale-[0.99] text-zinc-950 font-medium transition-all cursor-pointer"
                >
                  Next Question →
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Result Screen */}
      {screen === "result" && (
        <div className="p-6 sm:p-12 text-center">
          <p className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500 mb-2.5 sm:mb-3">
            Assessment Summary
          </p>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-100 mb-1">
            {studentName.trim() || "জয়"}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mb-6 sm:mb-8">
            {activeLevel?.title}
          </p>

          <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-6 sm:p-8 mb-6 sm:mb-8 max-w-xs mx-auto">
            <div className="text-4xl sm:text-5xl font-semibold font-mono text-zinc-100 tracking-tight mb-2">
              {score}
              <span className="text-xl sm:text-2xl font-normal text-zinc-600">
                /{questions.length}
              </span>
            </div>
            <div className="text-[11px] sm:text-xs font-mono uppercase tracking-wider text-zinc-400">
              {percent}% Accuracy
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 justify-center max-w-sm mx-auto">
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
      )}
    </div>
  );
}
