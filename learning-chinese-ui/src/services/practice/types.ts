type PracticeAnswerView = {
  response: string;
  score: number | null;
  feedback: string | null;
};

type PracticeRubric = {
  criteria: string[];
  targetWords: string[];
};

export type PracticeQuestion = {
  id: string;
  position: number;
  type: "MULTIPLE_CHOICE" | "FILL_IN_BLANK" | "WRITING";
  source: "RULE_BASED" | "AI";
  prompt: string;
  options: string[] | null;
  rubric: PracticeRubric | null;
  maxScore: number;
  answer: PracticeAnswerView | null;
};

export type PracticeSession = {
  id: string;
  levelCode: string;
  aiProvider: string;
  questions: PracticeQuestion[];
};

export type PracticeAnswerResult = {
  questionId: string;
  response: string;
  score: number;
  maxScore: number;
  feedback: string;
  gradedBy: "RULE_BASED" | "AI";
};
