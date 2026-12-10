"use client";

import { Alert, Button, Radio } from "antd";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { postAuth } from "../../lib/auth";
import type { UserLevel } from "../../lib/user-level";
import { useHydrated } from "../common/use-hydrated";

export function LevelPicker({ levels }: { levels: UserLevel[] }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [selected, setSelected] = useState<number | undefined>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || selected === undefined || saving) return;

    setSaving(true);
    setError(false);
    try {
      const response = await postAuth("me/level", { levelId: selected });
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (response.ok) {
        router.refresh();
        return;
      }
    } catch {
      // Keep the selection available so the user can retry.
    }
    setError(true);
    setSaving(false);
  }

  return (
    <form onSubmit={save} className="min-w-0 rounded-2xl border border-app-border bg-app-surface p-5 sm:p-7" aria-labelledby="level-title" aria-busy={!hydrated || saving}>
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
            <div key={id} className={`rounded-xl border ${selected === id ? "border-app-primary bg-app-accent-surface" : "border-app-border bg-app-canvas"}`}>
              <Radio value={id} className="min-h-11 w-full font-semibold">{code}</Radio>
            </div>
          ))}
        </div>
      </Radio.Group>
      {error && <div className="mt-4"><Alert type="error" showIcon title="Chưa lưu được trình độ. Vui lòng thử lại." /></div>}
      <div className="mt-5 flex justify-end">
        <Button type="primary" htmlType="submit" size="large" loading={saving} disabled={!hydrated || selected === undefined} className="w-full sm:w-auto">
          Lưu và tiếp tục
        </Button>
      </div>
    </form>
  );
}
