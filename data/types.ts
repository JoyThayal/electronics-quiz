export type Question =
  | {
      type: "mcq";
      topic: string;
      question: string;
      options: string[];
      answer: number;
      explanation: string;
    }
  | {
      type: "multi";
      topic: string;
      question: string;
      options: string[];
      answer: number[];
      explanation: string;
    }
  | {
      type: "fill";
      topic: string;
      question: string;
      acceptedAnswers: string[];
      explanation: string;
    }
  | {
      type: "saq";
      topic: string;
      question: string;
      modelAnswer: string;
      explanation: string;
    };

export interface QuizLevel {
  id: string;
  title: string;
  questions: Question[];
}
