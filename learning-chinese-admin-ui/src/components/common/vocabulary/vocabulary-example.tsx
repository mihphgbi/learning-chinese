import type { VocabularyExampleData } from "../../../services/vocabulary/types";

export function VocabularyExample({ example }: { example: VocabularyExampleData | null }) {
  if (!example) return "—";

  return (
    <div className="grid gap-1 whitespace-pre-line wrap-anywhere">
      {example.textZh && <span lang="zh-Hans">{example.textZh}</span>}
      {example.translationVi && <span className="text-caption text-app-muted">{example.translationVi}</span>}
    </div>
  );
}
