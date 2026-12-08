import React, { useState } from "react";
import { QuizLevel } from "@/data/types";
import { ScoreHistoryItem } from "@/utils/quizHelpers";

interface StartScreenProps {
  levels: QuizLevel[];
  customLevelIds: string[];
  selectedLevelId: string;
  onSelectLevel: (id: string) => void;
  studentName: string;
  onChangeStudentName: (name: string) => void;
  onStart: () => void;
  history: ScoreHistoryItem[];
  onDeleteItem: (item: ScoreHistoryItem) => void;
  onClearHistory: () => void;
  onImportLevel: (rawCode: string) => Promise<boolean>;
  onDeleteLevel: (level: QuizLevel) => void;
}

export default function StartScreen({
  levels,
  customLevelIds,
  selectedLevelId,
  onSelectLevel,
  studentName,
  onChangeStudentName,
  onStart,
  history,
  onDeleteItem,
  onClearHistory,
  onImportLevel,
  onDeleteLevel,
}: StartScreenProps) {
  const [showImportBox, setShowImportBox] = useState(false);
  const [rawCode, setRawCode] = useState("");
  const [isSavingLevel, setIsSavingLevel] = useState(false);

  const selectedLevel = levels.find((l) => l.id === selectedLevelId);
  const isCustomSelected = selectedLevel
    ? customLevelIds.includes(selectedLevel.id)
    : false;

  const handleSavePastedLevel = async () => {
    if (!rawCode.trim()) return alert("আগে কোড বা JSON পেস্ট করো।");
    setIsSavingLevel(true);
    const ok = await onImportLevel(rawCode);
    setIsSavingLevel(false);
    if (ok) {
      setRawCode("");
      setShowImportBox(false);
    }
  };

  return (
    <div className="p-5 sm:p-10">
      <div className="max-w-md mx-auto">
        <div className="mb-6 sm:mb-8">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-100 mb-2">
            অ্যাসেসমেন্ট শুরু করো
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            মডিউল এবং পরীক্ষার্থীর নাম নির্বাচন করে শুরু করো। প্রতিটি প্রশ্নের
            অপশন এলোমেলো (shuffled) থাকবে এবং সব উত্তর সাবমিট করার পর একদম শেষে
            ফলাফল ও স্কোরবোর্ড সেভ হবে।
          </p>
        </div>

        <div className="space-y-5 sm:space-y-6 mb-7 sm:mb-9">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.15em] text-zinc-500">
                01 / Module Selection
              </label>
              <button
                type="button"
                onClick={() => setShowImportBox((prev) => !prev)}
                className="text-[11px] font-medium text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
              >
                {showImportBox ? "✕ Close" : "+ Add New Level"}
              </button>
            </div>

            {showImportBox && (
              <div className="mb-3.5 p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2.5">
                <p className="text-[11px] text-zinc-400">
                  নতুন লেভেলের কোড বা JSON নিচে পেস্ট করে Save চাপো—সাথে সাথে
                  ডাটাবেসে যোগ হয়ে যাবে:
                </p>
                <textarea
                  rows={5}
                  value={rawCode}
                  onChange={(e) => setRawCode(e.target.value)}
                  placeholder='export const level4: QuizLevel = { id: "level4", title: "...", questions: [...] };'
                  className="w-full p-2.5 text-xs font-mono rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600"
                />
                <button
                  type="button"
                  disabled={isSavingLevel}
                  onClick={handleSavePastedLevel}
                  className="w-full py-2 text-xs font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSavingLevel
                    ? "Saving to Database..."
                    : "Save & Add Level ✓"}
                </button>
              </div>
            )}

            <div className="relative">
              <select
                value={selectedLevelId}
                onChange={(e) => onSelectLevel(e.target.value)}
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

            {isCustomSelected && selectedLevel && (
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => onDeleteLevel(selectedLevel)}
                  className="text-[11px] text-rose-400/90 hover:text-rose-300 transition-colors cursor-pointer"
                >
                  🗑️ Delete Selected Custom Level
                </button>
              </div>
            )}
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
                  onClick={() => onChangeStudentName(name)}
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
              onChange={(e) => onChangeStudentName(e.target.value)}
              placeholder="অথবা নাম লেখো..."
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-zinc-950/90 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
            />
          </div>
        </div>

        <button
          onClick={onStart}
          className="w-full py-3.5 rounded-xl bg-zinc-100 hover:bg-white active:scale-[0.99] text-zinc-950 font-semibold text-xs sm:text-sm tracking-wide transition-all cursor-pointer"
        >
          Start Assessment →
        </button>

        {history.length > 0 && (
          <div className="mt-8 pt-6 border-t border-zinc-800/80">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.15em] text-zinc-400">
                Saved Score History ({history.length})
              </span>
              <button
                type="button"
                onClick={onClearHistory}
                className="text-[11px] text-zinc-500 hover:text-rose-400 transition-colors cursor-pointer"
              >
                Clear All
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-zinc-950/80 border border-zinc-800/90 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-zinc-100">
                        {item.candidate}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-500">
                        {item.date}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                      {item.levelTitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="text-right font-mono">
                      <div className="text-zinc-100 font-semibold">
                        {item.score}/{item.total}
                      </div>
                      <div
                        className={`text-[10px] ${
                          item.percent >= 70
                            ? "text-emerald-400"
                            : item.percent >= 40
                              ? "text-amber-400"
                              : "text-rose-400"
                        }`}
                      >
                        {item.percent}%
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteItem(item)}
                      title="এই স্কোরটি ডিলিট করো"
                      aria-label="Delete score"
                      className="w-7 h-7 rounded-lg bg-zinc-900/90 hover:bg-rose-500/15 border border-zinc-800 hover:border-rose-500/40 text-zinc-500 hover:text-rose-400 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
