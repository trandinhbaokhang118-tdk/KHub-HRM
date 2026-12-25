import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { Button, Form, Modal, ErrorBox } from "../components";
import { api, ApiError } from "../api";
import type { Schedule, Shift } from "../types";
import { useWorkspace } from "../workspace";
import { hasPermission } from "../access";
import { date } from "../time";
import { missingPositions } from "./missing-positions";

export function PublishSchedule({
  current,
  missing,
  disabled,
  onPublished,
}: {
  current?: Schedule;
  missing: number;
  disabled?: boolean;
  onPublished?: () => void;
}) {
  const { me, refresh, period } = useWorkspace();
  const [publishing, setPublishing] = useState<{
    id: string;
    version: number;
    inputRevision: number;
  } | null>(null);
  if (!hasPermission(me, "schedule.publish")) return null;
  return (
    <>
      <Button
        disabled={
          disabled || current?.state !== "draft" || !current.assignments.length
        }
        title={
          current?.state === "draft" && !current.assignments.length
            ? "Phân công ít nhất một nhân viên để công bố lịch"
            : undefined
        }
        onClick={() =>
          current &&
          setPublishing({
            id: current.id,
            version: current.version,
            inputRevision: me.branch.revision,
          })
        }
      >
        <Send size={17} /> Công bố lịch
      </Button>
      <Modal
        open={!!publishing}
        onClose={() => setPublishing(null)}
        title="Công bố lịch cho đội ngũ"
        description="Nhân viên sẽ nhận thông báo. Bản công bố được giữ nguyên trong lịch sử."
      >
        <Form
          label="Xác nhận công bố"
          disabled={
            !current?.assignments.length ||
            current.state !== "draft" ||
            !publishing ||
            publishing.id !== current?.id ||
            publishing.version !== current?.version ||
            publishing.inputRevision !== me.branch.revision
          }
          onSubmit={async () => {
            try {
              await api("/schedules/" + publishing!.id + "/publish", "POST", {
                version: publishing!.version,
                input_revision: publishing!.inputRevision,
              });
            } catch (err) {
              if (err instanceof ApiError && err.status === 409)
                await refresh();
              throw err;
            }
            onPublished?.();
            await refresh();
            setPublishing(null);
          }}
        >
          {period && (
            <strong>
              {me.branch.name} · Tuần bắt đầu{" "}
              {date(period.start_at, {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </strong>
          )}
          <p>
            {current?.assignments.length} lượt phân công trong{" "}
            {new Set(current?.assignments.map((a) => a.shift_id)).size} ca. Hệ
            thống sẽ kiểm tra lại từng phân công.
          </p>
          {missing > 0 && (
            <p role="status" className="validation-box">
              Còn thiếu {missing} vị trí. Chỉ nhân viên đã được phân ca mới nhận
              lịch. Bạn có thể bổ sung người bằng bản điều chỉnh khi tuần còn mở
              xếp lịch.
            </p>
          )}
          {publishing &&
            (publishing.id !== current?.id ||
              publishing.version !== current.version ||
              publishing.inputRevision !== me.branch.revision) && (
              <p role="alert">
                Lịch đã thay đổi. Hãy đóng và kiểm tra lại trước khi công bố.
              </p>
            )}
        </Form>
      </Modal>
    </>
  );
}

export function ReviewPublication({ periodId }: { periodId: string }) {
  const schedules = useQuery({
    queryKey: ["schedules", periodId],
    queryFn: () => api<Schedule[]>("/periods/" + periodId + "/schedules"),
  });
  const shifts = useQuery({
    queryKey: ["shifts", periodId],
    queryFn: () => api<Shift[]>("/periods/" + periodId + "/shifts"),
  });
  const current = schedules.data?.find((s) => s.state === "draft");
  if (schedules.error || shifts.error)
    return <ErrorBox error={schedules.error || shifts.error} />;
  const missing = missingPositions(shifts.data ?? [], current);
  return (
    <PublishSchedule
      current={current}
      missing={missing}
      disabled={!shifts.data || schedules.isFetching || shifts.isFetching}
    />
  );
}
