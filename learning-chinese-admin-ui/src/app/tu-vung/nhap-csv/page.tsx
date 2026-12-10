import { redirect } from "next/navigation";
import { AdminSection } from "../../../components/common/admin-section";
import { adminUnavailableMessage } from "../../../lib/auth-client";
import { getAdminSession } from "../../../lib/auth-server";
import { VocabularyCsvImport } from "./vocabulary-csv-import";

export default async function VocabularyImportPage() {
  const session = await getAdminSession();
  if (session.status === "anonymous") redirect("/login");

  return (
    <AdminSection title="Nhập từ vựng CSV" backHref="/tu-vung" backLabel="Danh sách từ vựng">
      {session.status === "authenticated" ? <VocabularyCsvImport /> : <p role="status">{adminUnavailableMessage}</p>}
    </AdminSection>
  );
}
