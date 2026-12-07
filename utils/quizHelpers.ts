import { createClient } from "@supabase/supabase-js";
import { Question } from "@/data/types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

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

// Fetch latest 30 scores from Supabase
export async function fetchSupabaseHistory(): Promise<ScoreHistoryItem[]> {
  const { data, error } = await supabase
    .from("quiz_results")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(30);

  if (error || !data) {
    console.error("Error fetching quiz history:", error);
    return [];
  }

  return data.map((row) => ({
    id: row.id,
    candidate: row.candidate,
    levelId: row.level_id,
    levelTitle: row.level_title,
    score: row.score,
    total: row.total,
    percent: row.percent,
    date: new Date(row.created_at).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }),
  }));
}

// Save a new quiz attempt to Supabase
export async function saveSupabaseResult(payload: {
  candidate: string;
  levelId: string;
  levelTitle: string;
  score: number;
  total: number;
  percent: number;
}): Promise<ScoreHistoryItem | null> {
  const { data, error } = await supabase
    .from("quiz_results")
    .insert({
      candidate: payload.candidate,
      level_id: payload.levelId,
      level_title: payload.levelTitle,
      score: payload.score,
      total: payload.total,
      percent: payload.percent,
    })
    .select()
    .single();

  if (error || !data) {
    console.error("Error saving quiz result:", error);
    return null;
  }

  return {
    id: data.id,
    candidate: data.candidate,
    levelId: data.level_id,
    levelTitle: data.level_title,
    score: data.score,
    total: data.total,
    percent: data.percent,
    date: new Date(data.created_at).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

// Update score if SAQ manual grading changes
export async function updateSupabaseResultScore(
  id: string,
  score: number,
  percent: number,
): Promise<void> {
  const { error } = await supabase
    .from("quiz_results")
    .update({ score, percent })
    .eq("id", id);

  if (error) {
    console.error("Error updating quiz result:", error);
  }
}

// Clear all saved history
export async function clearSupabaseHistory(): Promise<void> {
  const { error } = await supabase
    .from("quiz_results")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");

  if (error) {
    console.error("Error clearing history:", error);
  }
}

// Delete a single score record by ID
export async function deleteSupabaseResult(id: string): Promise<boolean> {
  const { error } = await supabase
    .from("quiz_results")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Error deleting quiz result:", error);
    return false;
  }
  return true;
}