"use client";

import { Badge, Button, Card } from "antd";
import { useActionState } from "react";
import { checkBackend, type ConnectionStatus } from "./check-backend";

const statuses = {
  unchecked: { color: "default", text: "Chưa kiểm tra" },
  checking: { color: "processing", text: "Đang kiểm tra…" },
  healthy: { color: "success", text: "Backend đang chạy" },
  unavailable: { color: "error", text: "Không kết nối được với backend" },
} as const;

export function BackendConnection() {
  const [status, submit, pending] = useActionState<ConnectionStatus>(checkBackend, "unchecked");
  const display = statuses[pending ? "checking" : status];

  return (
    <Card role="region" aria-labelledby="backend-connection-heading">
      <form action={submit} className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid gap-2">
          <h2 id="backend-connection-heading" className="text-section font-semibold">
            Backend Spring Boot
          </h2>
          <div role="status">
            <Badge status={display.color} text={display.text} />
          </div>
        </div>
        <Button htmlType="submit" type="primary" loading={pending}>
          Kiểm tra kết nối
        </Button>
      </form>
    </Card>
  );
}
