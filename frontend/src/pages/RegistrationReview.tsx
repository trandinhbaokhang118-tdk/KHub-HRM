import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Settings, CheckCheck, Info } from "lucide-react";
import { api } from "../api";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import { useWorkspace } from "../workspace";
import { ScheduleWeekPicker } from "../ScheduleWeekPicker";
import { dayKey, clock } from "../time";
import { addDay } from "./weekly-dates";
import "./weekly-operations.css";
type Policy = {
  enabled: boolean;
  show_count: boolean;
  show_names: boolean;
  open_day: number;
  open_time: string;
  close_day: number;
  close_time: string;
  advance_weeks: number;
  auto_review: boolean;
  version: number;
};
const weekdays = [
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
  "Chủ Nhật",
];
type Registration = {
  employee_id: string;
  employee_name: string;
  shift_id: string;
  label: string;
  start_at: string;
  end_at: string;
};
export function RegistrationReview() {
  const { me, period, periods, selectPeriod } = useWorkspace(),
    client = useQueryClient();
  const [settings, setSettings] = useState(false),
    [confirm, setConfirm] = useState(false),
    [error, setError] = useState<unknown>(null);
  const config = useQuery({
    queryKey: ["registration-policy", me.branch.id],
    queryFn: () => api<Policy>("/registration-settings"),
  });
  const rows = useQuery({
    queryKey: ["weekly-registrations", me.branch.id, period?.id],
    queryFn: () => api<Registration[]>(`/periods/${period!.id}/registrations`),
    enabled: !!period,
    refetchInterval: 15000,
  });
  const review = useQuery({
    queryKey: ["registration-review", me.branch.id, period?.id],
    queryFn: () =>
      api<{
        reviewed: boolean;
        count: number;
        closes_at: string;
        opens_at: string;
      }>(`/registration-settings/${period!.id}/review`),
    enabled: !!period,
  });
  async function reload() {
    await client.invalidateQueries({
      predicate: (q) =>
        [
          "registration-review",
          "weekly-registrations",
          "periods",
          "registration-policy",
        ].includes(String(q.queryKey[0])),
    });
  }
  return (
    <div className="registration-review">
      <div className="registration-notice">
        <Info size={19} />
        <span>
          Bạn chỉ có thể duyệt đăng ký lịch làm việc{" "}
          <strong>1 lần mỗi tuần</strong>
        </span>
      </div>
      <div className="weekly-toolbar">
        <div className="weekly-filter">
          <select
            aria-label="Cơ sở duyệt đăng ký"
            disabled
            value={me.branch.id}
          >
            <option value={me.branch.id}>{me.branch.name}</option>
          </select>
          {period && (
            <ScheduleWeekPicker
              period={period}
              periods={periods || []}
              onSelect={(id) => selectPeriod?.(id)}
            />
          )}
          <Button
            onClick={() => {
              void rows.refetch();
              void review.refetch();
            }}
          >
            Lọc
          </Button>
        </div>
        <div className="weekly-review-actions">
          <Button onClick={() => setSettings(true)}>
            <Settings size={17} /> Cấu hình đăng ký lịch làm việc
          </Button>
          <Button
            disabled={!period || review.data?.reviewed || !rows.data?.length}
            onClick={() => {
              setError(null);
              setConfirm(true);
            }}
          >
            <CheckCheck size={17} />{" "}
            {review.data?.reviewed
              ? "Đã duyệt tuần này"
              : "Duyệt lịch làm việc"}
          </Button>
        </div>
      </div>
      {!!error && <ErrorBox error={error} />}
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
            <p className="weekly-empty">Chưa có dữ liệu đăng ký cho tuần này</p>
          )}
        </div>
      ) : (
        <p>Chưa có tuần làm việc. Tạo tuần ở mục Lịch làm việc.</p>
      )}
      {review.data?.reviewed && (
        <p role="status">
          Đã duyệt {review.data.count} lượt đăng ký tuần này.{" "}
          <Link to="/schedule">Mở lịch phân công để kiểm tra và công bố</Link>.
        </p>
      )}
      <Modal
        open={settings}
        onClose={() => setSettings(false)}
        title={`Cấu hình đăng ký lịch làm việc - ${me.branch.name}`}
        wide
      >
        {config.isLoading ? (
          <Loading />
        ) : config.error ? (
          <ErrorBox error={config.error} retry={() => config.refetch()} />
        ) : (
          config.data && (
            <PolicyForm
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
      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Duyệt đăng ký lịch tuần"
      >
        <Form
          label="Xác nhận duyệt đăng ký"
          onSubmit={async () => {
            await api(`/registration-settings/${period!.id}/review`, "POST");
            setConfirm(false);
            await reload();
          }}
        >
          <p>
            Chốt danh sách đăng ký của tuần đang chọn. Sau khi duyệt không thay
            đổi đăng ký tuần đó.
          </p>
          <p>
            Đây là duyệt đăng ký, chưa tự gán ca hoặc công bố lịch phân công. Mở
            Lịch làm việc để kiểm tra kỹ năng, giờ và vị trí.
          </p>
        </Form>
      </Modal>
    </div>
  );
}
function PolicyForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: Policy;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [data, setData] = useState(initial);
  const update = (key: keyof Policy, value: boolean | string | number) =>
    setData({ ...data, [key]: value });
  return (
    <div className="registration-policy">
      <Form
        label="Lưu cấu hình"
        footer={
          <Button variant="secondary" onClick={onClose}>
            Quay lại
          </Button>
        }
        onSubmit={async () => {
          await api("/registration-settings", "PUT", data);
          await onSaved();
        }}
      >
        {(
          [
            ["enabled", "Cho phép nhân viên đăng ký lịch làm việc"],
            ["show_count", "Cho phép nhân viên xem số lượng người đã đăng ký"],
            ["show_names", "Cho phép nhân viên xem tên những người đã đăng ký"],
          ] as const
        ).map(([key, label]) => (
          <label className="weekly-switch" key={key}>
            <input
              role="switch"
              type="checkbox"
              checked={data[key]}
              onChange={(e) => update(key, e.target.checked)}
            />
            <span>{label}</span>
          </label>
        ))}
        <div className="registration-policy-grid">
          <Field label="Chọn kiểu đăng ký lịch *">
            <select disabled>
              <option>Hàng tuần</option>
            </select>
          </Field>
          <Field label="Ngày mở đăng ký *">
            <select
              value={data.open_day}
              onChange={(e) => update("open_day", Number(e.target.value))}
            >
              {weekdays.map((name, i) => (
                <option key={i} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Giờ mở đăng ký *">
            <input
              type="time"
              required
              value={data.open_time}
              onChange={(e) => update("open_time", e.target.value)}
            />
          </Field>
          <Field label="Ngày đóng đăng ký *">
            <select
              value={data.close_day}
              onChange={(e) => update("close_day", Number(e.target.value))}
            >
              {weekdays.map((name, i) => (
                <option key={i} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Giờ đóng đăng ký *">
            <input
              type="time"
              required
              value={data.close_time}
              onChange={(e) => update("close_time", e.target.value)}
            />
          </Field>
        </div>
        <p className="registration-notice">
          Nhân viên đăng ký từ {data.open_time} {weekdays[data.open_day]} đến{" "}
          {data.close_time} {weekdays[data.close_day]}, trước tuần làm việc{" "}
          {data.advance_weeks} tuần. Giới hạn thêm bởi hạn đăng ký của tuần. Sau
          khi đóng mới duyệt đăng ký.
        </p>
        <label className="weekly-switch">
          <input
            type="checkbox"
            role="switch"
            checked={data.auto_review}
            onChange={(e) => update("auto_review", e.target.checked)}
          />
          <span>
            Tự động duyệt đăng ký sau giờ đóng (không tự công bố lịch)
          </span>
        </label>
        <Field label="Cho phép đăng ký trước (tuần)">
          <input
            type="number"
            min={1}
            max={12}
            required
            value={data.advance_weeks}
            onChange={(e) => update("advance_weeks", Number(e.target.value))}
          />
        </Field>
      </Form>
    </div>
  );
}
