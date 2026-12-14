export type VocabularyExampleData = { textZh: string; translationVi: string };

export type VocabularyWord = {
  id: string;
  hanzi: string;
  pinyin: string;
  meaningVi: string;
  partOfSpeech: string | null;
  levelId: number | null;
  levelCode: string | null;
  lessonId: string | null;
  lessonTitle: string | null;
  status: "DRAFT" | "PUBLISHED";
  example: VocabularyExampleData | null;
};

type Level = { id: number; code: string };
export type Lesson = { id: string; levelId: number; title: string };

export type VocabularyPageData = {
  items: VocabularyWord[];
  levels: Level[];
  lessons: Lesson[];
  page: number;
  pageSize: number;
  total: number;
};

export type VocabularyUpdate = {
  partOfSpeech: string | null;
  levelId: number | null;
  lesson: { id: string | null };
  example: VocabularyExampleData | null;
};
