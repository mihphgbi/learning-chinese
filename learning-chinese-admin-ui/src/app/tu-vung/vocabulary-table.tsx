"use client";

import { Alert, Form, Modal, Pagination, Select, Table, type TableColumnsType } from "antd";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { TextButton } from "../../components/common/button/text-button";
import { FormDialogActions } from "../../components/common/dialog/form-dialog-actions";
import { TextAreaInput } from "../../components/common/input/text-area-input";
import { TextInput } from "../../components/common/input/text-input";
import { adminUnavailableMessage } from "../../constants/backend";
import { editFormId, lessonFormId, noLessonLabel, unassigned, unassignedLabel } from "./constants";
import type { EditingFields, LessonFields, LevelOption } from "./types";
import type { Lesson, VocabularyPageData, VocabularyWord } from "../../services/vocabulary/types";
import { wordColumns } from "./word-columns";
import { createVocabularyLesson, updateVocabulary } from "../../services/vocabulary/service";

export function VocabularyTable({ data, onRefresh }: { data: VocabularyPageData; onRefresh: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<VocabularyWord>();
  const [creatingLesson, setCreatingLesson] = useState(false);
  const [message, setMessage] = useState("");
  const levelOptions = data.levels.map(({ id, code }) => ({ value: id, label: code }));

  function refresh(message: string) {
    setMessage(message);
    onRefresh();
  }

  const columns: TableColumnsType<VocabularyWord> = [...wordColumns, {
    title: "Thao tác",
    key: "edit",
    width: 85,
    fixed: "right",
    render: (_, word) => (
      <TextButton
        label="Sửa"
        size="small"
        aria-label={`Sửa ${word.hanzi}`}
        disabled={pending}
        onClick={() => {
          setMessage("");
          setEditing(word);
        }}
      />
    ),
  }];

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      {message && <Alert title={message} type="success" showIcon />}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-caption text-app-muted">{data.total} từ vựng</p>
        <TextButton
          label="Tạo bài khóa"
          disabled={pending}
          onClick={() => {
            setMessage("");
            setCreatingLesson(true);
          }}
        />
      </div>
      <Table<VocabularyWord>
        aria-label="Danh sách từ vựng"
        columns={columns}
        dataSource={data.items}
        rowKey="id"
        size="small"
        scroll={{ x: 1305 }}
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
        <VocabularyEditor
          word={editing}
          levelOptions={levelOptions}
          lessons={data.lessons}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            refresh("Đã lưu thay đổi.");
          }}
        />
      )}
      {creatingLesson && (
        <LessonCreator levelOptions={levelOptions} onClose={() => setCreatingLesson(false)} onSaved={() => {
          setCreatingLesson(false);
          refresh("Đã tạo bài khóa.");
        }} />
      )}
    </div>
  );
}

function VocabularyEditor({ word, levelOptions, lessons, onClose, onSaved }: {
  word: VocabularyWord;
  levelOptions: LevelOption[];
  lessons: Lesson[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form] = Form.useForm<EditingFields>();
  const levelId = Form.useWatch("levelId", form);
  const levels = [{ value: unassigned, label: unassignedLabel }, ...levelOptions];
  const lessonOptions = [
    { value: unassigned, label: noLessonLabel },
    ...lessons.filter((lesson) => lesson.levelId === levelId).map(({ id, title }) => ({ value: id, label: title })),
  ];

  async function save(values: EditingFields) {
    setSaving(true);
    setError("");
    try {
      const textZh = values.exampleZh.trim();
      const translationVi = values.exampleVi.trim();
      const exampleChanged = textZh !== (word.example?.textZh ?? "")
        || translationVi !== (word.example?.translationVi ?? "");
      const response = await updateVocabulary(word.id, {
        partOfSpeech: values.partOfSpeech?.trim() || null,
        levelId: values.levelId === unassigned ? null : values.levelId,
        lesson: { id: values.lessonId === unassigned ? null : values.lessonId },
        example: exampleChanged ? { textZh, translationVi } : null,
      });
      if (response.status === 401) {
        window.location.assign("/login");
        return;
      }
      if (!response.ok) {
        setError(response.message || adminUnavailableMessage);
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
      footer={<FormDialogActions formId={editFormId} submitLabel="Lưu thay đổi" saving={saving} onCancel={onClose} />}
      closable={!saving}
      keyboard={!saving}
      mask={{ closable: !saving }}
    >
      <p className="mb-4 text-body"><span lang="zh-Hans" className="font-semibold">{word.hanzi}</span> · {word.pinyin}</p>
      {error && <Alert className="mb-4" title={error} type="error" showIcon />}
      <Form<EditingFields>
        form={form}
        id={editFormId}
        layout="vertical"
        initialValues={{
          partOfSpeech: word.partOfSpeech ?? "",
          levelId: word.levelId ?? unassigned,
          lessonId: word.lessonId ?? unassigned,
          exampleZh: word.example?.textZh ?? "",
          exampleVi: word.example?.translationVi ?? "",
        }}
        disabled={saving}
        onValuesChange={(changed: Partial<EditingFields>) => {
          if (changed.levelId !== undefined) form.setFieldValue("lessonId", unassigned);
        }}
        onFinish={save}
      >
        <Form.Item name="partOfSpeech" label="Từ loại" rules={[{
          validator: (_, value?: string) => Array.from(value?.trim() ?? "").length <= 50
            ? Promise.resolve()
            : Promise.reject(new Error("Từ loại tối đa 50 ký tự.")),
        }]}>
          <TextInput />
        </Form.Item>
        <Form.Item name="levelId" label="Cấp độ">
          <Select options={levels} virtual={false} />
        </Form.Item>
        <Form.Item name="lessonId" label="Bài khóa">
          <Select
            disabled={saving || lessonOptions.length === 1}
            options={lessonOptions}
            virtual={false}
          />
        </Form.Item>
        <p className="mb-3 text-caption text-app-muted">Có thể để trống bản dịch tiếng Việt.</p>
        <Form.Item name="exampleZh" label="Câu ví dụ tiếng Trung">
          <TextAreaInput autoSize={{ minRows: 2, maxRows: 4 }} lang="zh-Hans" />
        </Form.Item>
        <Form.Item name="exampleVi" label="Bản dịch tiếng Việt">
          <TextAreaInput autoSize={{ minRows: 2, maxRows: 4 }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

function LessonCreator({ levelOptions, onClose, onSaved }: {
  levelOptions: LevelOption[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save({ levelId, title }: LessonFields) {
    setSaving(true);
    setError("");
    try {
      const response = await createVocabularyLesson(levelId, title);
      if (response.status === 401) {
        window.location.assign("/login");
        return;
      }
      if (!response.ok) {
        setError(response.message || adminUnavailableMessage);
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
      title="Tạo bài khóa"
      onCancel={onClose}
      footer={<FormDialogActions formId={lessonFormId} submitLabel="Tạo bài khóa" saving={saving} onCancel={onClose} />}
      closable={!saving}
      keyboard={!saving}
      mask={{ closable: !saving }}
    >
      {error && <Alert className="mb-4" title={error} type="error" showIcon />}
      <Form<LessonFields> id={lessonFormId} layout="vertical" disabled={saving} onFinish={save}>
        <Form.Item name="levelId" label="Cấp độ" rules={[{ required: true, message: "Hãy chọn cấp độ." }]}>
          <Select options={levelOptions} virtual={false} />
        </Form.Item>
        <Form.Item name="title" label="Tên bài khóa" rules={[{ required: true, whitespace: true, message: "Hãy nhập tên bài khóa." }]}>
          <TextInput maxLength={150} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
