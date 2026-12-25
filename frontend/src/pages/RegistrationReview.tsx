import {
  RegistrationPolicyForm,
  type RegistrationPolicy,
} from "./RegistrationPolicyForm";
import "./registration-review.css";
import { RequestInbox } from "../ShiftRequests";
import { BranchFilter } from "../BranchFilter";
import { CalendarField } from "../CalendarField";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Settings, CheckCheck, Info, CalendarPlus, Plus } from "lucide-react";
import { api } from "../api";
import { Button, ErrorBox, Form, Loading, Modal } from "../components";
import { useWorkspace } from "../workspace";
import { ReviewPublication } from "./PublishSchedule";
import { ScheduleWeekPicker } from "../ScheduleWeekPicker";
import { dayKey, clock, date, localInput, toISO } from "../time";
import { addDay } from "./weekly-dates";
import "./weekly-operations.css";
type Registration = {
  employee_id: string;
  employee_name: string;
  shift_id: string;
  label: string;
  start_at: string;
  end_at: string;
};
type Delta = {
  added: Registration[];
  removed: Registration[];
  warnings: string[];
};
type Receipt = Delta & {
  number: number;
  actor_id: string | null;
  created_at: string;
  count: number;
};
type Review = Delta & {
  reviewed: boolean;
  reopened: boolean;
  can_reopen: boolean;
  count: number;
  closes_at: string;
  version: number;
  token: string;
  history: Receipt[];
};
function unchanged(r: Delta) {
  return !r.added.length && !r.removed.length;
}
function stamp(value: string) {
  return date(value) + " · " + clock(value);
}
function Changes({ data }: { data: Delta }) {
  return (
    <div className="rr-changes">
      {unchanged(data) && <p>Không có thay đổi so với lần duyệt trước.</p>}
      {(["added", "removed"] as const).map(
        (kind) =>
          data[kind].length > 0 && (
            <section key={kind}>
              <strong>
                {kind === "added" ? "Thêm" : "Hủy"} ({data[kind].length})
              </strong>
              {data[kind].map((r) => (
                <div key={r.employee_id + ":" + r.shift_id}>
                  {r.employee_name} · {r.label}{" "}
                  {r.start_at && (
                    <>
                      · {stamp(r.start_at)} – {clock(r.end_at)}
                    </>
                  )}
                </div>
              ))}
            </section>
          ),
      )}
      {data.warnings.map((w) => (
        <p className="rr-warning" key={w}>
          {w}
        </p>
      ))}
    </div>
  );
}
export function RegistrationReview() {
  const { me, period, periods, selectPeriod } = useWorkspace(),
    client = useQueryClient();
  const [settings, setSettings] = useState(false),
    [confirm, setConfirm] = useState<{
      pid: string;
      end: string;
      data: Review;
    } | null>(null);
  const config = useQuery({
    queryKey: ["registration-policy", me.branch.id],
    queryFn: () => api<RegistrationPolicy>("/registration-settings"),
  });
  const rows = useQuery({
    queryKey: ["weekly-registrations", me.branch.id, period?.id],
    queryFn: () => api<Registration[]>(`/periods/${period!.id}/registrations`),
    enabled: !!period,
    refetchInterval: 15000,
  });
  const review = useQuery({
    queryKey: ["registration-review", me.branch.id, period?.id],
    queryFn: () => api<Review>(`/registration-settings/${period!.id}/review`),
    enabled: !!period,
    refetchInterval: 15000,
  });
  const current = review.data;
  const ready =
    config.data?.enabled &&
    (config.data.version !== 0 || !!current?.version || !!rows.data?.length);
  const waiting =
    current &&
    !current.reviewed &&
    !current.reopened &&
    !!config.data?.version &&
    Date.parse(current.closes_at) > Date.now();
  const action = current?.reviewed
    ? current.can_reopen
      ? "Mở lại đăng ký"
      : "Tuần đã kết thúc"
    : current?.reopened
      ? unchanged(current)
        ? "Đóng đợt"
        : "Duyệt thay đổi"
      : "Duyệt lịch làm việc";
  const selected = confirm?.data;
  async function reload() {
    await client.invalidateQueries({
      predicate: (q) =>
        [
          "registration-review",
          "weekly-registrations",
          "registrations",
          "periods",
          "registration-policy",
          "owner-settings",
        ].includes(String(q.queryKey[0])),
    });
  }
  return (
    <div className="registration-review">
      <RequestInbox key={me.branch.id} />
      {ready && (
        <div className="registration-notice">
          <Info size={19} />
          <span>
            {current?.reopened ? (
              <>
                Đợt bổ sung {current.version + 1} ·{" "}
                {Date.parse(current.closes_at) > Date.now()
                  ? "Nhận đăng ký đến"
                  : "Đã hết hạn lúc"}{" "}
                {stamp(current.closes_at)}
              </>
            ) : waiting ? (
              <>
                Có thể duyệt sau khi đóng đăng ký lúc {stamp(current.closes_at)}
              </>
            ) : (
              "Bạn có thể mở lại đăng ký nhiều lần trong tuần. Lịch đã công bố được giữ nguyên."
            )}
          </span>
        </div>
      )}
      <div className="weekly-toolbar">
        <div className="weekly-filter">
          <BranchFilter label="Cơ sở duyệt đăng ký" />
          {period && (
            <ScheduleWeekPicker
              period={period}
              periods={periods || []}
              onSelect={(id) => selectPeriod?.(id)}
            />
          )}
          <Button
            onClick={() => {
              void config.refetch();
              if (period) {
                void rows.refetch();
                void review.refetch();
              }
            }}
          >
            Lọc
          </Button>
          {period && <ReviewPublication key={period.id} periodId={period.id} />}
        </div>
        {ready && (
          <div className="weekly-review-actions">
            <Button onClick={() => setSettings(true)}>
              <Settings size={17} /> Cấu hình đăng ký lịch làm việc
            </Button>
            <Button
              disabled={
                !period ||
                !current ||
                !!review.error ||
                !!waiting ||
                (current.reviewed
                  ? !current.can_reopen
                  : !current.reopened && !current.added?.length)
              }
              onClick={() =>
                period &&
                current &&
                setConfirm({
                  pid: period.id,
                  end: period.end_at,
                  data: current,
                })
              }
            >
              {current?.reviewed ? (
                <CalendarPlus size={17} />
              ) : (
                <CheckCheck size={17} />
              )}{" "}
              {action}
            </Button>
          </div>
        )}
      </div>
      {review.error && (
        <ErrorBox error={review.error} retry={() => review.refetch()} />
      )}
      {config.isLoading ? (
        <Loading />
      ) : config.error ? (
        <ErrorBox error={config.error} retry={() => config.refetch()} />
      ) : !ready ? (
        <section className="rr-onboarding">
          <span className="rr-calendar">
            <CalendarPlus size={32} />
          </span>
          <h1>Chi nhánh này chưa mở đăng ký lịch</h1>
          <p>
            Mở đăng ký để nhân viên tự chọn ca trên app, rồi bạn chỉ cần kiểm
            tra và duyệt. Chỉ cần cài một lần, các kỳ sau
            <br className="rr-desktop-break" /> hệ thống tự mở và đóng theo lịch
            bạn đặt.
          </p>
          <div className="rr-steps">
            {[
              [
                "Chọn ca mở đăng ký",
                "Ca nào mở cho nhân viên chọn, mỗi ca cần bao nhiêu người.",
              ],
              [
                "Đặt giờ mở và đóng",
                "Ví dụ: mở thứ Hai, đóng 22:00 thứ Sáu cho lịch tuần sau.",
              ],
              [
                "Bật đăng ký",
                "Nhân viên bắt đầu chọn ca trên app theo thời gian được cấu hình.",
              ],
            ].map(([title, text], i) => (
              <article key={title}>
                <span>{i + 1}</span>
                <h2>{title}</h2>
                <p>{text}</p>
              </article>
            ))}
          </div>
          <Button onClick={() => setSettings(true)}>
            <Plus size={18} /> Mở đăng ký lịch
          </Button>
        </section>
      ) : (
        <>
          {current?.reopened && (
            <div className="rr-round">
              <strong>Thay đổi từ lần duyệt {current.version}</strong>
              <Changes data={current} />
            </div>
          )}
          {rows.error ? (
            <ErrorBox error={rows.error} retry={() => rows.refetch()} />
          ) : rows.isLoading ? (
            <Loading />
          ) : period ? (
            <div className="weekly-table-wrap">
              <table className="weekly-table registration-week-table">
                <thead>
                  <tr>
                    {Array.from({ length: 7 }, (_, i) => (
                      <th key={i}>
                        {["T2", "T3", "T4", "T5", "T6", "T7", "CN"][i]} -{" "}
                        {addDay(dayKey(period.start_at), i).slice(8)}/
                        {addDay(dayKey(period.start_at), i).slice(5, 7)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {Array.from({ length: 7 }, (_, i) => (
                      <td key={i}>
                        {rows.data
                          ?.filter(
                            (r) =>
                              dayKey(r.start_at) ===
                              addDay(dayKey(period.start_at), i),
                          )
                          .map((r) => (
                            <article key={`${r.employee_id}:${r.shift_id}`}>
                              <strong>{r.employee_name}</strong>
                              <p>{r.label}</p>
                              <small>
                                {clock(r.start_at)} → {clock(r.end_at)}
                              </small>
                            </article>
                          ))}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
              {!rows.data?.length && (
                <p className="weekly-empty">
                  Chưa có dữ liệu đăng ký cho tuần này
                </p>
              )}
            </div>
          ) : (
            <p>Chưa có tuần làm việc. Tạo tuần ở mục Lịch làm việc.</p>
          )}
          {!!current?.history?.length && (
            <section className="rr-round">
              <strong>Lịch sử duyệt</strong>
              {[...current.history].reverse().map((h) => (
                <details key={h.number}>
                  <summary>
                    Đợt {h.number} · {stamp(h.created_at)} ·{" "}
                    {unchanged(h) ? "Đóng đợt" : h.count + " lượt đăng ký"}
                    {!h.actor_id && " · Tự động"}
                  </summary>
                  <Changes data={h} />
                </details>
              ))}
            </section>
          )}
          {review.data?.reviewed && (
            <p role="status">
              Đã duyệt {review.data.count} lượt đăng ký tuần này.{" "}
              <Link to="/schedule">
                Mở lịch phân công để kiểm tra và công bố
              </Link>
              .
            </p>
          )}
        </>
      )}
      <Modal
        open={settings}
        onClose={() => setSettings(false)}
        title="Cấu hình đăng ký lịch làm việc"
        description={me.branch.name}
        className="rr-settings-modal"
        wide
      >
        {config.isLoading ? (
          <Loading />
        ) : config.error ? (
          <ErrorBox error={config.error} retry={() => config.refetch()} />
        ) : (
          config.data && (
            <RegistrationPolicyForm
              key={config.data.version}
              initial={config.data}
              onClose={() => setSettings(false)}
              onSaved={async () => {
                setSettings(false);
                await reload();
              }}
            />
          )
        )}
      </Modal>
      {confirm && selected && confirm.pid === period?.id && (
        <Modal
          open
          onClose={() => {
            setConfirm(null);
            void reload();
          }}
          title={
            selected.reviewed
              ? "Mở lại đăng ký"
              : unchanged(selected)
                ? "Đóng đợt bổ sung"
                : "Duyệt đăng ký lịch tuần"
          }
          description={me.branch.name + " · Tuần từ " + date(period.start_at)}
        >
          <Form
            label={
              selected.reviewed
                ? "Xác nhận mở lại"
                : unchanged(selected)
                  ? "Xác nhận đóng đợt"
                  : "Xác nhận duyệt đăng ký"
            }
            onSubmit={async (form) => {
              const root = `/registration-settings/${confirm.pid}`;
              if (selected.reviewed)
                await api(root + "/reopen", "POST", {
                  version: selected.version,
                  deadline: toISO(String(form.get("deadline"))),
                });
              else
                await api(root + "/review", "POST", {
                  token: selected.token,
                  close_unchanged: unchanged(selected),
                });
              setConfirm(null);
              await reload();
            }}
          >
            {selected.reviewed ? (
              <>
                <p>
                  Nhân viên có thể thêm hoặc hủy đăng ký cho các ca chưa bắt
                  đầu. Các lần duyệt trước được lưu trong lịch sử.
                </p>
                <label>
                  Hạn đăng ký bổ sung (giờ Việt Nam)
                  <CalendarField
                    type="datetime-local"
                    name="deadline"
                    required
                    min={localInput(new Date(Date.now() + 60000).toISOString())}
                    max={localInput(confirm.end)}
                    defaultValue={localInput(
                      new Date(
                        Math.min(
                          Date.now() + 86400000,
                          Date.parse(confirm.end),
                        ),
                      ).toISOString(),
                    )}
                  />
                </label>
                {config.data?.auto_review && (
                  <p>Hệ thống sẽ tự duyệt khi hết hạn.</p>
                )}
              </>
            ) : (
              <>
                <Changes data={selected} />
                {selected.reopened &&
                  Date.parse(selected.closes_at) > Date.now() && (
                    <p>
                      Xác nhận sẽ đóng đăng ký ngay, trước hạn{" "}
                      {stamp(selected.closes_at)}.
                    </p>
                  )}
              </>
            )}
            <p>Thao tác này không tự phân ca hay thay đổi lịch đã công bố.</p>
          </Form>
        </Modal>
      )}
    </div>
  );
}
