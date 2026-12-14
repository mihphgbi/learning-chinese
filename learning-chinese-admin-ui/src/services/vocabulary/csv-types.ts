import type { VocabularyExampleData } from "./types";

export type CsvRow = {
  line: number;
  hanzi: string;
  pinyin: string;
  meaningVi: string;
  partOfSpeech: string | null;
  level: string;
  lesson: string | null;
  status: string;
  example: VocabularyExampleData | null;
  errors: string[];
};

export type CsvPreview = { importId: string; rows: CsvRow[]; invalidCount: number };

export type CsvAction = "preview" | "import";
export type CsvImportResult = { importedCount: number };
