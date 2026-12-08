"use client";

import React, { useState, useEffect, useMemo } from "react";
import { QuizLevel, Question } from "@/data/types";
import {
  UserResponse,
  EvaluatedItem,
  ScoreHistoryItem,
  prepareShuffledQuestions,
  fetchSupabaseHistory,
  saveSupabaseResult,
  updateSupabaseResultScore,
  deleteSupabaseResult,
  clearSupabaseHistory,
  fetchSupabaseLevels,
  importAndSaveLevel,
  deleteSupabaseLevel,
} from "@/utils/quizHelpers";
import StartScreen from "./quiz/StartScreen";
import QuizScreen from "./quiz/QuizScreen";
import ResultScreen from "./quiz/ResultScreen";

interface QuizEngineProps {
  levels: QuizLevel[];
}

export default function QuizEngine({ levels }: QuizEngineProps) {
  const [selectedLevelId, setSelectedLevelId] = useState<string>(
    levels[0]?.id || "",
  );
  const [studentName, setStudentName] = useState<string>("জয়");
  const [screen, setScreen] = useState<"start" | "quiz" | "result">("start");

  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);

  const [selectedMcq, setSelectedMcq] = useState<number | null>(null);
  const [selectedMulti, setSelectedMulti] = useState<number[]>([]);
  const [fillInput, setFillInput] = useState<string>("");
  const [saqInput, setSaqInput] = useState<string>("");

  const [responses, setResponses] = useState<Record<number, UserResponse>>({});
  const [evaluatedResults, setEvaluatedResults] = useState<EvaluatedItem[]>([]);
  const [history, setHistory] = useState<ScoreHistoryItem[]>([]);
  const [customLevels, setCustomLevels] = useState<QuizLevel[]>([]);
  const [currentAttemptId, setCurrentAttemptId] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [rawLevelCode, setRawLevelCode] = useState<string>("");
  const [isSavingLevel, setIsSavingLevel] = useState<boolean>(false);

  const allAvailableLevels = useMemo(() => {
    const map = new Map<string, QuizLevel>();
    levels.forEach((l) => map.set(l.id, l));
    customLevels.forEach((l) => map.set(l.id, l));
    return Array.from(map.values());
  }, [levels, customLevels]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchSupabaseHistory(), fetchSupabaseLevels()]).then(
      ([items, dbLevels]) => {
        if (active) {
          setHistory(items);
          setCustomLevels(dbLevels);
        }
      },
    );
    return () => {
      active = false;
    };
  }, []);

  const handleImportLevel = async (rawCode: string): Promise<boolean> => {
    const res = await importAndSaveLevel(rawCode);
    if (!res.success || !res.level) {
      alert(`❌ এরর: ${res.error}`);
      return false;
    }

    setCustomLevels((prev) => {
      const filtered = prev.filter((l) => l.id !== res.level!.id);
      return [...filtered, res.level!];
    });
    setSelectedLevelId(res.level.id);
    alert(`✅ "${res.level.title}" সফলভাবে যোগ হয়েছে!`);
    return true;
  };

  const handleDeleteCustomLevel = async (level: QuizLevel) => {
    const confirmed = confirm(
      `⚠️ সতর্কতা (Warning):\n\nতুমি কি নিশ্চিতভাবে "${level.title}" মডিউলটি ডাটাবেস থেকে স্থায়ীভাবে ডিলিট করতে চাও?\n\nডিলিট করলে এই মডিউলের সব প্রশ্ন চিরতরে মুছে যাবে!`,
    );
    if (!confirmed) return;

    const success = await deleteSupabaseLevel(level.id);
    if (success) {
      const remaining = customLevels.filter((l) => l.id !== level.id);
      setCustomLevels(remaining);
      setSelectedLevelId(levels[0]?.id || remaining[0]?.id || "");
      alert(`🗑️ "${level.title}" ডিলিট করা হয়েছে।`);
    } else {
      alert(
        "মডিউলটি ডিলিট করতে সমস্যা হয়েছে, Supabase Delete Policy চেক করো।",
      );
    }
  };

  const handleModalSave = async () => {
    if (!rawLevelCode.trim()) return alert("আগে নতুন লেভেলের কোড পেস্ট করো।");
    setIsSavingLevel(true);
    const ok = await handleImportLevel(rawLevelCode);
    setIsSavingLevel(false);
    if (ok) {
      setRawLevelCode("");
      setShowAddModal(false);
    }
  };

  const handleDeleteHistoryItem = async (item: ScoreHistoryItem) => {
    const confirmed = confirm(
      `⚠️ সতর্কতা (Warning):\n\nতুমি কি নিশ্চিতভাবে "${item.candidate}"-এর "${item.levelTitle}" (${item.score}/${item.total}) স্কোর রেকর্ডটি স্থায়ীভাবে ডিলিট করতে চাও?\n\nডিলিট করলে এটি ডাটাবেস থেকে চিরতরে মুছে যাবে!`,
    );
    if (!confirmed) return;

    const success = await deleteSupabaseResult(item.id);
    if (success) {
      setHistory((prev) => prev.filter((h) => h.id !== item.id));
    } else {
      alert("স্কোরটি ডিলিট করতে সমস্যা হয়েছে, আবার চেষ্টা করো।");
    }
  };

  const handleClearHistory = async () => {
    const confirmed = confirm(
      "⚠️ সতর্কতা (Warning):\n\nতুমি কি ডাটাবেস থেকে জয় এবং বিজয়ের সেভ করা সমস্ত স্কোর হিস্ট্রি চিরতরে মুছে ফেলতে চাও?\n\nএই কাজটি আর ফিরিয়ে আনা যাবে না!",
    );
    if (!confirmed) return;

    await clearSupabaseHistory();
    setHistory([]);
  };

  const activeLevel =
    allAvailableLevels.find((l) => l.id === selectedLevelId) ||
    allAvailableLevels[0];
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
    setSessionQuestions(prepareShuffledQuestions(activeLevel.questions));
    setCurrentIndex(0);
    setResponses({});
    setEvaluatedResults([]);
    setCurrentAttemptId(null);
    loadSavedInputForIndex(0, {});
    setScreen("quiz");
  };

  const handleRestart = async () => {
    setSessionQuestions([]);
    setResponses({});
    setEvaluatedResults([]);
    setCurrentIndex(0);
    setCurrentAttemptId(null);
    setScreen("start");
    const latest = await fetchSupabaseHistory();
    setHistory(latest);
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

    try {
      const results: EvaluatedItem[] = await Promise.all(
        sessionQuestions.map(async (q, i): Promise<EvaluatedItem> => {
          const res = finalResponses[i];

          if (q.type === "mcq" && res?.type === "mcq") {
            return {
              questionIndex: i,
              question: q.question,
              topic: q.topic,
              userAnswerText: q.options[res.selected],
              correctAnswerText: q.options[q.answer],
              explanation: q.explanation,
              isCorrect: res.selected === q.answer,
            };
          }

          if (q.type === "multi" && res?.type === "multi") {
            const isCorrect =
              res.selected.length === q.answer.length &&
              res.selected.every((val) => q.answer.includes(val));
            return {
              questionIndex: i,
              question: q.question,
              topic: q.topic,
              userAnswerText: res.selected
                .map((idx) => q.options[idx])
                .join(", "),
              correctAnswerText: q.answer
                .map((idx) => q.options[idx])
                .join(", "),
              explanation: q.explanation,
              isCorrect,
            };
          }

          if (q.type === "fill" && res?.type === "fill") {
            const isCorrect = q.acceptedAnswers.some(
              (ans) => res.text.toLowerCase() === ans.toLowerCase(),
            );
            return {
              questionIndex: i,
              question: q.question,
              topic: q.topic,
              userAnswerText: res.text,
              correctAnswerText: q.acceptedAnswers[0],
              explanation: q.explanation,
              isCorrect,
            };
          }

          if (q.type === "saq" && res?.type === "saq") {
            try {
              const controller = new AbortController();
              const timeoutId = setTimeout(() => controller.abort(), 12000);

              const apiRes = await fetch("/api/grade-saq", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                signal: controller.signal,
                body: JSON.stringify({
                  question: q.question,
                  modelAnswer: q.modelAnswer,
                  userAnswer: res.text,
                }),
              });
              clearTimeout(timeoutId);

              if (!apiRes.ok) throw new Error("API failed");
              const data = await apiRes.json();

              if (data.fallback) {
                return {
                  questionIndex: i,
                  question: q.question,
                  topic: q.topic,
                  userAnswerText: res.text,
                  correctAnswerText: q.modelAnswer,
                  explanation: q.explanation,
                  isCorrect: false,
                  isSaqManual: true,
                };
              }

              return {
                questionIndex: i,
                question: q.question,
                topic: q.topic,
                userAnswerText: res.text,
                correctAnswerText: q.modelAnswer,
                explanation: data.feedback || q.explanation,
                isCorrect: Boolean(data.isCorrect),
                aiGraded: true,
              };
            } catch {
              return {
                questionIndex: i,
                question: q.question,
                topic: q.topic,
                userAnswerText: res.text,
                correctAnswerText: q.modelAnswer,
                explanation: q.explanation,
                isCorrect: false,
                isSaqManual: true,
              };
            }
          }

          return {
            questionIndex: i,
            question: q.question,
            topic: q.topic,
            userAnswerText: "উত্তর দেওয়া হয়নি",
            correctAnswerText: "",
            explanation: q.explanation,
            isCorrect: false,
          };
        }),
      );

      setEvaluatedResults(results);

      const calculatedScore = results.filter((r) => r.isCorrect).length;
      const total = sessionQuestions.length;
      const pct = total > 0 ? Math.round((calculatedScore / total) * 100) : 0;

      try {
        const savedRow = await saveSupabaseResult({
          candidate: studentName.trim() || "জয়",
          levelId: activeLevel.id,
          levelTitle: activeLevel.title,
          score: calculatedScore,
          total,
          percent: pct,
        });

        if (savedRow) {
          setCurrentAttemptId(savedRow.id);
          setHistory((prev) => [savedRow, ...prev]);
        }
      } catch (dbErr) {
        console.error("Database save error:", dbErr);
      }

      setScreen("result");
    } catch (err) {
      console.error("Evaluation error:", err);
      alert("মূল্যায়নে সাময়িক সমস্যা হয়েছে, আবার চেষ্টা করো।");
    } finally {
      setIsEvaluating(false);
    }
  };

  const toggleManualSaqGrade = async (qIndex: number, markCorrect: boolean) => {
    const updatedResults = evaluatedResults.map((item) =>
      item.questionIndex === qIndex
        ? { ...item, isCorrect: markCorrect, isSaqManual: false }
        : item,
    );
    setEvaluatedResults(updatedResults);

    if (currentAttemptId) {
      const newScore = updatedResults.filter((r) => r.isCorrect).length;
      const total = sessionQuestions.length;
      const newPct = total > 0 ? Math.round((newScore / total) * 100) : 0;

      await updateSupabaseResultScore(currentAttemptId, newScore, newPct);
      setHistory((prev) =>
        prev.map((h) =>
          h.id === currentAttemptId
            ? { ...h, score: newScore, percent: newPct }
            : h,
        ),
      );
    }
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

        <div className="flex items-center gap-2 shrink-0">
          {screen === "start" && (
            <button
              type="button"
              onClick={() => setShowAddModal((prev) => !prev)}
              className="px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25 active:scale-95 transition-all cursor-pointer"
            >
              {showAddModal ? "✕ Close" : "+ Add Level"}
            </button>
          )}

          {screen !== "start" && (
            <button
              onClick={handleRestart}
              disabled={isEvaluating}
              className="px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {screen === "start" && showAddModal && (
        <div className="p-4 sm:p-6 bg-zinc-950/95 border-b border-zinc-800 space-y-3">
          <span className="block text-xs font-semibold text-emerald-400">
            নতুন কুইজ লেভেল ইমপোর্ট করো (Paste Code / JSON)
          </span>
          <textarea
            rows={5}
            value={rawLevelCode}
            onChange={(e) => setRawLevelCode(e.target.value)}
            placeholder='export const level4: QuizLevel = { id: "level4", title: "...", questions: [...] };'
            className="w-full p-3 text-xs font-mono rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/50"
          />
          <button
            type="button"
            disabled={isSavingLevel}
            onClick={handleModalSave}
            className="w-full py-2.5 text-xs font-semibold rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-colors cursor-pointer disabled:opacity-50"
          >
            {isSavingLevel ? "Saving to Database..." : "Save & Add Level ✓"}
          </button>
        </div>
      )}

      {screen === "start" && (
        <StartScreen
          levels={allAvailableLevels}
          customLevelIds={customLevels.map((l) => l.id)}
          selectedLevelId={selectedLevelId}
          onSelectLevel={setSelectedLevelId}
          studentName={studentName}
          onChangeStudentName={setStudentName}
          onStart={handleStart}
          history={history}
          onDeleteItem={handleDeleteHistoryItem}
          onClearHistory={handleClearHistory}
          onImportLevel={handleImportLevel}
          onDeleteLevel={handleDeleteCustomLevel}
        />
      )}

      {screen === "quiz" && currentQ && (
        <QuizScreen
          studentName={studentName}
          currentIndex={currentIndex}
          totalCount={totalCount}
          currentQ={currentQ}
          isEvaluating={isEvaluating}
          selectedMcq={selectedMcq}
          onSelectMcq={setSelectedMcq}
          selectedMulti={selectedMulti}
          onToggleMulti={toggleMultiOption}
          fillInput={fillInput}
          onChangeFill={setFillInput}
          saqInput={saqInput}
          onChangeSaq={setSaqInput}
          onPrevious={handlePrevious}
          onNextOrFinish={handleNextOrFinish}
        />
      )}

      {screen === "result" && (
        <ResultScreen
          studentName={studentName}
          levelTitle={activeLevel?.title || ""}
          score={score}
          totalCount={totalCount}
          percent={percent}
          evaluatedResults={evaluatedResults}
          onCopySummary={copySummary}
          onRestart={handleRestart}
          onToggleManualSaq={toggleManualSaqGrade}
        />
      )}
    </div>
  );
}
