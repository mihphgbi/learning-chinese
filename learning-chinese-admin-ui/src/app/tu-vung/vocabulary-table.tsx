"use client";

import { Alert, Button, Form, Input, Modal, Pagination, Select, Table, type TableColumnsType } from "antd";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { adminUnavailableMessage, putAdminJson } from "../../lib/auth-client";

type VocabularyWord = {
  id: string;
  hanzi: string;
  pinyin: string;
  meaningVi: string;
  partOfSpeech: string | null;
  levelId: number | null;
  levelCode: string | null;
  status: "DRAFT" | "PUBLISHED";
};

type Level = { id: number; code: string };

export type VocabularyPageData = { items: VocabularyWord[]; levels: Level[]; page: number; pageSize: number; total: number };

const unassigned = "unassigned";
const unassignedLabel = "Chưa xếp cấp";
const editFormId = "edit-vocabulary";

const wordColumns: TableColumnsType<VocabularyWord> = [
  { title: "Chữ Hán", dataIndex: "hanzi", width: 105, render: (value: string) => <span lang="zh-Hans" className="wrap-anywhere">{value}</span> },
  { title: "Pinyin", dataIndex: "pinyin", width: 130, className: "wrap-anywhere" },
  { title: "Nghĩa tiếng Việt", dataIndex: "meaningVi", width: 220, className: "whitespace-pre-line wrap-anywhere" },
  { title: "Từ loại", dataIndex: "partOfSpeech", width: 125, className: "wrap-anywhere", render: (value: VocabularyWord["partOfSpeech"]) => value || "—" },
  { title: "Cấp độ", dataIndex: "levelCode", width: 115, render: (value: VocabularyWord["levelCode"]) => value || unassignedLabel },
  { title: "Trạng thái", dataIndex: "status", width: 125, render: (value: VocabularyWord["status"]) => value === "PUBLISHED" ? "Đã xuất bản" : "Bản nháp" },
];

export function VocabularyTable({ data }: { data: VocabularyPageData }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<VocabularyWord>();
  const [saved, setSaved] = useState(false);

  const columns: TableColumnsType<VocabularyWord> = [...wordColumns, {
    title: "Thao tác",
    key: "edit",
    width: 85,
    render: (_, word) => (
      <Button size="small" aria-label={`Sửa ${word.hanzi}`} disabled={pending} onClick={() => {
        setSaved(false);
        setEditing(word);
      }}>Sửa</Button>
    ),
  }];

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      {saved && <Alert title="Đã lưu thay đổi." type="success" showIcon />}
      <p className="text-caption text-app-muted">{data.total} từ vựng</p>
      <Table<VocabularyWord>
        aria-label="Danh sách từ vựng"
        columns={columns}
        dataSource={data.items}
        rowKey="id"
        size="small"
        scroll={{ x: 905 }}
        pagination={false}
        loading={pending}
        locale={{ emptyText: "Chưa có từ vựng." }}
      />
      {data.total > data.pageSize && (
        <Pagination
          className="justify-self-end"
          current={data.page}
          pageSize={data.pageSize}
          total={data.total}
          size="small"
          showSizeChanger={false}
          disabled={pending}
          onChange={(page) => startTransition(() => router.push(page === 1 ? "/tu-vung" : `/tu-vung?page=${page}`))}
        />
      )}
      {editing && (
        <VocabularyEditor word={editing} levels={data.levels} onClose={() => setEditing(undefined)} onSaved={() => {
          setEditing(undefined);
          setSaved(true);
          startTransition(() => router.refresh());
        }} />
      )}
    </div>
  );
}

type EditingFields = { partOfSpeech?: string; levelId: number | typeof unassigned };

function VocabularyEditor({ word, levels, onClose, onSaved }: {
  word: VocabularyWord;
  levels: Level[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const options = [{ value: unassigned, label: unassignedLabel }, ...levels.map(({ id, code }) => ({ value: id, label: code }))];

  async function save(values: EditingFields) {
    setSaving(true);
    setError("");
    try {
      const response = await putAdminJson(`vocabulary/${word.id}/classification`, {
        partOfSpeech: values.partOfSpeech?.trim() || null,
        levelId: values.levelId === unassigned ? null : values.levelId,
      });
      if (response.status === 401) {
        window.location.assign("/login");
        return;
      }
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        setError(problem?.message || adminUnavailableMessage);
        return;
      }
      onSaved();
    } catch {
      setError(adminUnavailableMessage);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title="Sửa từ vựng"
      onCancel={onClose}
      cancelText="Hủy"
      okText="Lưu thay đổi"
      okButtonProps={{ htmlType: "submit", form: editFormId }}
      confirmLoading={saving}
      cancelButtonProps={{ disabled: saving }}
      closable={!saving}
      keyboard={!saving}
      mask={{ closable: !saving }}
    >
      <p className="mb-4 text-body"><span lang="zh-Hans" className="font-semibold">{word.hanzi}</span> · {word.pinyin}</p>
      {error && <Alert className="mb-4" title={error} type="error" showIcon />}
      <Form<EditingFields>
        id={editFormId}
        layout="vertical"
        initialValues={{ partOfSpeech: word.partOfSpeech ?? "", levelId: word.levelId ?? unassigned }}
        disabled={saving}
        onFinish={save}
      >
        <Form.Item name="partOfSpeech" label="Từ loại" rules={[{
          validator: (_, value?: string) => Array.from(value?.trim() ?? "").length <= 50
            ? Promise.resolve()
            : Promise.reject(new Error("Từ loại tối đa 50 ký tự.")),
        }]}>
          <Input />
        </Form.Item>
        <Form.Item name="levelId" label="Cấp độ">
          <Select options={options} virtual={false} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
