import {
  RegistrationPolicyForm,
  type RegistrationPolicy,
} from "./RegistrationPolicyForm";
import "./registration-review.css";
import { BranchFilter } from "../BranchFilter";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Settings, CheckCheck, Info, CalendarPlus, Plus } from "lucide-react";
import { api } from "../api";
import { Button, ErrorBox, Form, Loading, Modal } from "../components";
import { useWorkspace } from "../workspace";
import { ScheduleWeekPicker } from "../ScheduleWeekPicker";
import { dayKey, clock } from "../time";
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
export function RegistrationReview() {
  const { me, period, periods, selectPeriod } = useWorkspace(),
    client = useQueryClient();
  const [settings, setSettings] = useState(false),
    [confirm, setConfirm] = useState(false),
    [error, setError] = useState<unknown>(null);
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
          "owner-settings",
        ].includes(String(q.queryKey[0])),
    });
  }
  return (
    <div className="registration-review">
      {config.data?.version !== 0 && config.data?.enabled && (
        <div className="registration-notice">
          <Info size={19} />
          <span>
            Bạn chỉ có thể duyệt đăng ký lịch làm việc{" "}
            <strong>1 lần mỗi tuần</strong>
          </span>
        </div>
      )}
      <div className="weekly-toolbar">
        <div className="weekly-filter">
          <BranchFilter label="Cơ sở duyệt đăng ký" />
          {config.data?.version !== 0 && config.data?.enabled && period && (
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
        </div>
        {config.data?.version !== 0 && config.data?.enabled && (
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
        )}
      </div>
      {!!error && <ErrorBox error={error} />}
      {config.isLoading ? (
        <Loading />
      ) : config.error ? (
        <ErrorBox error={config.error} retry={() => config.refetch()} />
      ) : !config.data?.enabled || config.data.version === 0 ? (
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
