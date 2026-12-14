"use client";

import { AdminSection } from "../../../components/common/layout/admin-section";
import { adminUnavailableMessage } from "../../../constants/backend";
import { getAdminProfile } from "../../../services/auth/service";
import { useAdminPageData } from "../../../hooks/use-admin-page-data";
import { VocabularyCsvImport } from "./vocabulary-csv-import";

export default function VocabularyImportPage() {
  const { data: admin } = useAdminPageData(getAdminProfile);

  return (
    <AdminSection title="Nhập từ vựng CSV" backHref="/tu-vung" backLabel="Danh sách từ vựng">
      {admin && <VocabularyCsvImport />}
      {admin === null && <p role="status">{adminUnavailableMessage}</p>}
    </AdminSection>
  );
}
