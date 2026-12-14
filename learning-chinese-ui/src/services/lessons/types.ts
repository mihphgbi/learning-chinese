export type LessonWord = {
  id: string;
  hanzi: string;
  pinyin: string;
  meaningVi: string;
  partOfSpeech: string | null;
  example: { textZh: string; translationVi: string } | null;
};

export type LessonCatalog = { levelCode: string; lessons: { id: string; title: string }[] };
export type VocabularyDeck = { levelCode: string; lessonTitle: string; words: LessonWord[] };
