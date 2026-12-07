import { Question } from "@/data/types";

export type UserResponse =
  | { type: "mcq"; selected: number }
  | { type: "multi"; selected: number[] }
  | { type: "fill"; text: string }
  | { type: "saq"; text: string };

export interface EvaluatedItem {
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

export interface ScoreHistoryItem {
  id: string;
  candidate: string;
  levelId: string;
  levelTitle: string;
  score: number;
  total: number;
  percent: number;
  date: string;
}

const STORAGE_KEY = "electronics_quiz_history_v1";
const EMPTY_HISTORY: ScoreHistoryItem[] = [];
let cachedRawHistory: string | null = null;
let cachedParsedHistory: ScoreHistoryItem[] = EMPTY_HISTORY;

export function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function prepareShuffledQuestions(rawQuestions: Question[]): Question[] {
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

// External Store helpers for useSyncExternalStore
export function subscribeQuizHistory(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener("quiz-history-updated", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("quiz-history-updated", callback);
  };
}

export function getQuizHistorySnapshot(): ScoreHistoryItem[] {
  if (typeof window === "undefined") return EMPTY_HISTORY;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRawHistory) {
      cachedRawHistory = raw;
      cachedParsedHistory = raw ? JSON.parse(raw) : EMPTY_HISTORY;
    }
    return cachedParsedHistory;
  } catch {
    return EMPTY_HISTORY;
  }
}

export function getQuizHistoryServerSnapshot(): ScoreHistoryItem[] {
  return EMPTY_HISTORY;
}

export function persistQuizHistory(items: ScoreHistoryItem[]): void {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(items);
    localStorage.setItem(STORAGE_KEY, raw);
    cachedRawHistory = raw;
    cachedParsedHistory = items;
    window.dispatchEvent(new Event("quiz-history-updated"));
  } catch (err) {
    console.error("Failed to save history:", err);
  }
}
