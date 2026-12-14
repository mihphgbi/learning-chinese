"use client";

import Link from "next/link";
import { useCallback } from "react";
import { AdminSection } from "../../components/common/layout/admin-section";
import { adminUnavailableMessage } from "../../constants/backend";
import { useAdminPageData } from "../../hooks/use-admin-page-data";
import { listVocabulary } from "../../services/vocabulary/service";
import { VocabularyTable } from "./vocabulary-table";

export function VocabularyList({ page }: { page: number }) {
  const load = useCallback((signal: AbortSignal) => listVocabulary(page, signal), [page]);
  const { data, refresh } = useAdminPageData(load);
  return (
    <AdminSection title="Danh sách từ vựng" actions={data && (
      <Link href="/tu-vung/nhap-csv" className="rounded-sm font-semibold text-app-primary hover:underline">Nhập từ vựng CSV</Link>
    )}>
      {data && <VocabularyTable data={data} onRefresh={refresh} />}
      {data === null && <p role="status">{adminUnavailableMessage}</p>}
    </AdminSection>
  );
}
