"use client";

import { Radio } from "antd";
import { useState, type FormEvent } from "react";
import { TextButton } from "@/components/common/button/text-button";
import { useHydrated } from "@/hooks/use-hydrated";
import { useToast } from "@/hooks/use-toast";
import { UnauthorizedError } from "@/services/auth/errors";
import { updateLearnerLevel } from "@/services/users/service";
import type { UserLevel } from "@/services/users/types";

export function LevelPicker({ levels, onSaved }: { levels: UserLevel[]; onSaved: () => void }) {
  const hydrated = useHydrated();
  const showToast = useToast();
  const [selected, setSelected] = useState<number | undefined>();
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || selected === undefined || saving) return;

    setSaving(true);
    try {
      const response = await updateLearnerLevel(selected);
      if (response.ok) {
        showToast({ type: "success", title: "Đã lưu trình độ.", key: "learner-level" });
        onSaved();
        return;
      }
    } catch (error) {
      if (error instanceof UnauthorizedError) return;
    } finally {
      setSaving(false);
    }
    showToast({ type: "error", title: "Chưa lưu được trình độ. Vui lòng thử lại.", key: "learner-level" });
  }

  return (
    <form onSubmit={save} className="w-full max-w-2xl min-w-0 rounded-3xl border border-app-border bg-app-surface p-5 sm:p-7" aria-labelledby="level-title" aria-busy={!hydrated || saving}>
      <h2 id="level-title" className="text-section font-bold">Chọn trình độ hiện tại</h2>
      <p className="mb-5 mt-1 text-caption text-app-muted">Chọn một cấp độ HSK để lưu vào hồ sơ của bạn.</p>
      <Radio.Group
        role="radiogroup"
        aria-labelledby="level-title"
        name="levelId"
        value={selected}
        onChange={(event) => setSelected(event.target.value)}
        disabled={!hydrated || saving}
        className="w-full"
        styles={{
          item: { alignItems: "center", margin: 0, paddingInline: 8 },
          itemLabel: { paddingInlineStart: 6, paddingInlineEnd: 0 },
        }}
      >
        <div className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-3 sm:gap-3">
          {levels.map(({ id, code }) => (
            <div key={id} className={`rounded-xl border motion-safe:transition-colors ${selected === id ? "border-app-primary bg-app-accent-surface" : "border-app-border bg-app-canvas hover:border-app-primary"}`}>
              <Radio value={id} className="min-h-12 w-full font-semibold">{code}</Radio>
            </div>
          ))}
        </div>
      </Radio.Group>
      <div className="mt-5 flex justify-end">
        <TextButton
          label="Lưu và tiếp tục"
          variant="primary"
          buttonType="submit"
          size="large"
          loading={saving}
          disabled={!hydrated || selected === undefined}
          className="w-full sm:w-auto"
        />
      </div>
    </form>
  );
}
