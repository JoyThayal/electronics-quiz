import { QuizLevel } from "./types";
import { level1 } from "./level1";
// ভবিষ্যতে নতুন লেভেল যোগ করলে নিচে ইমপোর্ট করবে:
// import { level2 } from "./level2";

export const allLevels: QuizLevel[] = [
  level1,
  // level2,
];
