import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminSection } from "../../components/common/admin-section";
import { adminUnavailableMessage } from "../../lib/auth-client";
import { fetchAdmin } from "../../lib/auth-server";
import { VocabularyTable, type VocabularyPageData } from "./vocabulary-table";

export default async function VocabularyPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const pageNumber = Number((await searchParams).page);
  const page = Number.isInteger(pageNumber) && pageNumber > 0 && pageNumber <= 2147483647 ? pageNumber : 1;
  const response = await fetchAdmin(`vocabulary?page=${page}`).catch(() => undefined);
  if (response === null || response?.status === 401) redirect("/login");
  const data: VocabularyPageData | null = response?.ok ? await response.json().catch(() => null) : null;

  return (
    <AdminSection title="Danh sách từ vựng" actions={data && (
      <Link href="/tu-vung/nhap-csv" className="rounded-sm font-semibold text-app-primary hover:underline">Nhập từ vựng CSV</Link>
    )}>
      {data ? <VocabularyTable data={data} /> : <p role="status">{adminUnavailableMessage}</p>}
    </AdminSection>
  );
}
