import QuizEngine from "@/components/QuizEngine";
import { allLevels } from "@/data";

export default function Home() {
  return (
    <main className="min-h-dvh bg-[#09090b] text-zinc-100 flex items-center justify-center p-3 sm:p-6 selection:bg-zinc-100 selection:text-zinc-950">
      <QuizEngine levels={allLevels} />
    </main>
  );
}
