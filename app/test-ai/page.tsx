"use client";

import React, { useState } from "react";
import Link from "next/link";
import { allLevels } from "@/data";

export default function TestAiPage() {
  // সব লেভেল থেকে শুধুমাত্র SAQ প্রশ্নগুলো আলাদা করে নিচ্ছি
  const saqQuestions = allLevels.flatMap((lvl) =>
    lvl.questions
      .filter((q) => q.type === "saq")
      .map((q) => ({ ...q, levelTitle: lvl.title })),
  );

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [userAnswer, setUserAnswer] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<{
    isCorrect?: boolean;
    feedback?: string;
    fallback?: boolean;
    reason?: string;
  } | null>(null);

  const currentQ = saqQuestions[selectedIdx];

  const handleTestSubmit = async () => {
    if (!currentQ || !userAnswer.trim() || loading) return;
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/grade-saq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: currentQ.question,
          modelAnswer: currentQ.modelAnswer,
          userAnswer: userAnswer.trim(),
        }),
      });
      const data = await res.json();
      setResult(data);
    } catch (error) {
      setResult({ fallback: true, reason: String(error) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[100dvh] bg-[#09090b] text-zinc-100 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-2xl bg-zinc-900/60 backdrop-blur-xl border border-zinc-800/90 rounded-2xl p-5 sm:p-8 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-4 mb-6 border-b border-zinc-800">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500">
              Developer Sandbox
            </p>
            <h1 className="text-base sm:text-lg font-semibold text-zinc-100">
              AI SAQ Grading Tester
            </h1>
          </div>
          <Link
            href="/"
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            ← Back to Quiz
          </Link>
        </div>

        {/* Question Selector */}
        <div className="mb-5">
          <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-500 mb-2">
            Select SAQ Question ({saqQuestions.length} Available)
          </label>
          <select
            value={selectedIdx}
            onChange={(e) => {
              setSelectedIdx(Number(e.target.value));
              setUserAnswer("");
              setResult(null);
            }}
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 focus:outline-none focus:border-zinc-600"
          >
            {saqQuestions.map((q, idx) => (
              <option key={idx} value={idx}>
                #{idx + 1} [{q.topic}] — {q.question.slice(0, 55)}...
              </option>
            ))}
          </select>
        </div>

        {currentQ && (
          <>
            {/* Question & Reference Answer */}
            <div className="p-4 rounded-xl bg-zinc-950/80 border border-zinc-800/80 mb-5 space-y-2">
              <p className="text-sm sm:text-base font-medium text-zinc-100">
                {currentQ.question}
              </p>
              <p className="text-xs text-zinc-400">
                <span className="text-zinc-500 font-mono">Reference:</span>{" "}
                {currentQ.modelAnswer}
              </p>
            </div>

            {/* Answer Input */}
            <textarea
              rows={3}
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="এখানে ইচ্ছেমতো সঠিক বা ভুল উত্তর লিখে AI টেস্ট করো..."
              className="w-full px-4 py-3 text-xs sm:text-sm rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 mb-4"
            />

            <button
              onClick={handleTestSubmit}
              disabled={loading || !userAnswer.trim()}
              className="w-full py-3 rounded-xl bg-zinc-100 hover:bg-white disabled:opacity-50 text-zinc-950 font-semibold text-xs sm:text-sm transition-all cursor-pointer mb-6"
            >
              {loading ? "Gemini AI যাচাই করছে..." : "Test AI Evaluation"}
            </button>

            {/* Result Output */}
            {result && (
              <div
                className={`p-4 rounded-xl border text-xs sm:text-sm leading-relaxed ${
                  result.fallback
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-200"
                    : result.isCorrect
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                      : "border-rose-500/30 bg-rose-500/10 text-rose-200"
                }`}
              >
                {result.fallback ? (
                  <>
                    <div className="font-semibold mb-1">
                      ⚠️ Fallback Mode Triggered
                    </div>
                    <div className="font-mono text-xs break-all text-amber-300/90">
                      Reason: {result.reason}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="font-semibold mb-1">
                      {result.isCorrect
                        ? "✅ AI Verdict: সঠিক উত্তর (+1)"
                        : "❌ AI Verdict: ভুল উত্তর (0)"}
                    </div>
                    <div className="text-zinc-300 text-xs">
                      {result.feedback}
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
