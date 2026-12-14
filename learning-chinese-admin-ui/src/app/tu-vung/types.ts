import type { unassigned } from "./constants";

export type EditingFields = {
  partOfSpeech?: string;
  levelId: number | typeof unassigned;
  lessonId: string;
  exampleZh: string;
  exampleVi: string;
};

export type LevelOption = { value: number; label: string };

export type LessonFields = { levelId: number; title: string };
