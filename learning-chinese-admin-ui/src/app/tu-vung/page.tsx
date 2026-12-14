import { VocabularyList } from "./vocabulary-list";

export default async function VocabularyPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const pageNumber = Number((await searchParams).page);
  const page = Number.isInteger(pageNumber) && pageNumber > 0 && pageNumber <= 2147483647 ? pageNumber : 1;
  return <VocabularyList page={page} />;
}
