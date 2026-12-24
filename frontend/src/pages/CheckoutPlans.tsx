import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock3 } from "lucide-react";
import { api } from "../api";
import { CalendarField } from "../CalendarField";
import { Button, ErrorBox, Field, Form, Modal } from "../components";
import { clock, date, localInput, toISO } from "../time";
import "./checkout-plans.css";

type Plan = {
  id: string;
  name: string;
  code: string;
  label: string;
  checked_in: string;
  start_at: string;
  end_at: string;
  planned_end: string | null;
  version: number;
};

function stamp(t: string) {
  return clock(t) + " · " + date(t);
}

export function CheckoutPlans({ period }: { period: string }) {
  const [editing, setEditing] = useState<Plan | null>(null);
  const [message, setMessage] = useState("");
  const query = useQuery({
    queryKey: ["checkout-plans", period],
    queryFn: () =>
      api<Plan[]>("/checkout-plans?period_id=" + encodeURIComponent(period)),
    refetchInterval: 10000,
    refetchOnWindowFocus: "always",
  });
  const rows = query.data || [];
  return (
    <>
      <details
        className="checkout-plans"
        open={rows.length > 0 || !!query.error}
      >
        <summary>
          <Clock3 size={17} /> Chỉnh giờ tan ca{" "}
          <span>{rows.length} đang làm</span>
        </summary>
        {query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : query.isLoading ? (
          <p>Đang tải…</p>
        ) : !rows.length ? (
          <p>
            Chỉ hiện nhân viên đã vào ca và chưa check-out trong tuần đang chọn.
          </p>
        ) : (
          rows.map((row) => (
            <div className="checkout-plan-row" key={row.id}>
              <div>
                <strong>
                  {row.name} · {row.code}
                </strong>
                <small>
                  {row.label} · {date(row.start_at)}
                </small>
              </div>
              <div>
                Vào lúc <strong>{stamp(row.checked_in)}</strong>
                <small>Tan ca gốc {stamp(row.end_at)}</small>
              </div>
              <div>
                Được về lúc{" "}
                <strong>{stamp(row.planned_end || row.end_at)}</strong>
              </div>
              <Button
                variant="secondary"
                onClick={() => {
                  setMessage("");
                  setEditing(row);
                }}
              >
                Chỉnh giờ
              </Button>
            </div>
          ))
        )}
        {message && <p role="status">{message}</p>}
      </details>
      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title="Chỉnh giờ tan ca"
          description="Giờ Việt Nam. Nhân viên vẫn cần tự check-out. Giờ công thực tế được duyệt riêng."
        >
          <p>
            <strong>
              {editing.name} · {editing.code}
            </strong>{" "}
            — {editing.label}
          </p>
          <p>
            Đã vào {stamp(editing.checked_in)} · Tan ca gốc{" "}
            {stamp(editing.end_at)}
          </p>
          <Form
            label="Lưu giờ tan ca"
            onSubmit={async (f) => {
              const value = String(f.get("end"));
              const end_at = toISO(value);
              if (
                Date.parse(end_at) <=
                  Math.max(
                    Date.parse(editing.checked_in),
                    Date.parse(editing.start_at),
                  ) ||
                Date.parse(end_at) < Math.floor(Date.now() / 60000) * 60000
              )
                throw new Error(
                  "Giờ tan ca phải sau giờ vào và không được trước phút hiện tại.",
                );
              if (Date.parse(end_at) > Date.parse(editing.end_at))
                throw new Error("Giờ tan ca không được muộn hơn giờ gốc.");
              await api("/checkout-plans/" + editing.id, "PUT", {
                end_at,
                version: editing.version,
                reason: f.get("reason"),
              });
              setMessage(
                editing.name +
                  " được về lúc " +
                  stamp(end_at) +
                  ". Đã gửi thông báo.",
              );
              setEditing(null);
              await query.refetch();
            }}
          >
            <Field label="Giờ tan ca mới">
              <CalendarField
                name="end"
                type="datetime-local"
                required
                defaultValue={localInput(editing.planned_end || editing.end_at)}
              />
            </Field>
            <small>
              Ca qua đêm cần chọn đúng ngày. Chọn lại giờ gốc để hủy việc về
              sớm.
            </small>
            <Field label="Lý do thay đổi">
              <textarea
                name="reason"
                rows={2}
                required
                minLength={5}
                maxLength={500}
                placeholder="Nhập ít nhất 5 ký tự"
              />
            </Field>
          </Form>
        </Modal>
      )}
    </>
  );
}
