import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { Button, ErrorBox, Field, Form, Modal } from "./components";
import { weekLabel } from "./schedule-week";
import { date, dayKey } from "./time";
import type { Period } from "./types";

type CopyResult = {
  schedule_id: string;
  copied_assignments: number;
  created_shifts: number;
};

const shortDate = { day: "2-digit", month: "2-digit" } as const;
function periodLabel(period: Period) {
  return `${weekLabel(dayKey(period.start_at))} (${date(period.start_at, shortDate)} – ${date(
    new Date(Date.parse(period.end_at) - 1).toISOString(),
    shortDate,
  )})`;
}

export function ScheduleCopyDialog({
  branchId,
  initialPeriod,
  periods,
  onClose,
  onSelect,
}: {
  branchId: string;
  initialPeriod: Period;
  periods: Period[];
  onClose: () => void;
  onSelect: (id: string) => void;
}) {
  const [source, setSource] = useState(initialPeriod.id);
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CopyResult | null>(null);
  const attempt = useRef({ payload: "", key: "" });
  const client = useQueryClient();
  const departments = useQuery({
    queryKey: ["schedule-copy-departments", branchId],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/departments"),
  });
  const ordered = [...periods].sort(
    (a, b) => Date.parse(a.start_at) - Date.parse(b.start_at),
  );
  const sourcePeriod = ordered.find((period) => period.id === source);
  const targets = ordered.filter(
    (period) =>
      sourcePeriod &&
      Date.parse(period.start_at) >= Date.parse(sourcePeriod.end_at),
  );

  return (
    <Modal
      open
      title="Sao chép lịch làm việc"
      wide
      dismissible={!busy}
      onClose={onClose}
      description={null}
    >
      {result ? (
        <div className="form">
          <p role="status">
            {result.copied_assignments
              ? `Đã sao chép ${result.copied_assignments} phân công vào bản nháp, tạo ${result.created_shifts} ca.`
              : "Các phân công đã có ở tuần đích."}
          </p>
          <div className="form-footer">
            <Button variant="secondary" onClick={onClose}>
              Đóng
            </Button>
            <Button
              onClick={() => {
                onSelect(target);
                onClose();
              }}
            >
              Xem tuần đích
            </Button>
          </div>
        </div>
      ) : (
        <Form
          label="Sao chép"
          pendingLabel="Đang sao chép…"
          disabled={!target || !departments.data || busy}
          footer={
            <Button variant="secondary" disabled={busy} onClick={onClose}>
              Quay lại
            </Button>
          }
          onSubmit={async (form) => {
            const departmentId = String(form.get("department") || "");
            const payload = {
              source_period_id: source,
              department_id: departmentId || null,
              include_extra: form.get("include_extra") === "on",
            };
            const fingerprint = JSON.stringify([target, payload]);
            if (attempt.current.payload !== fingerprint)
              attempt.current = {
                payload: fingerprint,
                key: crypto.randomUUID(),
              };
            setBusy(true);
            try {
              const response = await api<CopyResult>(
                `/periods/${target}/copy-schedule`,
                "POST",
                payload,
                true,
                attempt.current.key,
              );
              await Promise.all([
                client.invalidateQueries({ queryKey: ["shifts", target] }),
                client.invalidateQueries({ queryKey: ["schedules", target] }),
              ]);
              setResult(response);
            } finally {
              setBusy(false);
            }
          }}
        >
          <fieldset disabled={busy} className="sw-copy-fields">
            <Field label="Sao chép từ bộ phận">
              <select name="department" disabled={!departments.data}>
                <option value="">Tất cả bộ phận</option>
                {departments.data
                  ?.filter((department) => department.active)
                  .map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
              </select>
            </Field>
            {departments.isLoading && <p role="status">Đang tải bộ phận…</p>}
            {departments.error && (
              <ErrorBox
                error={departments.error}
                retry={() => departments.refetch()}
              />
            )}
            <Field label="Sao chép từ tuần">
              <select
                value={source}
                onChange={(event) => {
                  setSource(event.target.value);
                  setTarget("");
                }}
                required
              >
                {ordered.map((period) => (
                  <option key={period.id} value={period.id}>
                    {periodLabel(period)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Sang tuần">
              <select
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                required
              >
                <option value="" disabled>
                  Chọn tuần đích
                </option>
                {targets.map((period) => (
                  <option key={period.id} value={period.id}>
                    {periodLabel(period)}
                  </option>
                ))}
              </select>
            </Field>
            {!targets.length && (
              <p className="muted">Chưa có tuần nào được tạo sau tuần nguồn.</p>
            )}
            <label className="sw-copy-extra">
              <input type="checkbox" role="switch" name="include_extra" />
              Sao chép ca phát sinh
            </label>
          </fieldset>
        </Form>
      )}
    </Modal>
  );
}
