import { useState } from "react";
import { CalendarField } from "../CalendarField";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import { Button, ErrorBox } from "../components";
import { Link } from "react-router-dom";
import "./salary-settings.css";

type Props = {
  draft: Record<string, unknown>;
  update: (key: string, value: unknown) => void;
  toggle: (key: string, label: string, description?: string) => React.ReactNode;
  busy: boolean;
};

export function SalarySettings({ draft: d, update, toggle, busy }: Props) {
  const start = Number(d.start_day);
  const mode = String(d.recovery_mode ?? "all");
  const percent = mode === "percent";
  const limitKey = percent ? "recovery_percent" : "recovery_fixed_vnd";
  const limit = d[limitKey] ?? (percent ? 20 : 500000);
  const example = Math.min(
    5000000,
    percent ? Math.floor((5000000 * Number(limit)) / 100) : Number(limit),
  );

  const month = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    month: "numeric",
    year: "numeric",
  }).formatToParts(new Date());
  const cycle =
    "thang " +
    month.find((x) => x.type === "month")?.value +
    " nam " +
    month.find((x) => x.type === "year")?.value;
  const day = (key: string, label: string) => (
    <label>
      {label}
      <select
        value={Number(d[key])}
        onChange={(e) => update(key, Number(e.target.value))}
      >
        {Array.from({ length: 31 }, (_, i) => (
          <option key={i} value={i + 1}>
            Ngày {i + 1}
          </option>
        ))}
      </select>
    </label>
  );
  const schedule = (key: string, label: string) => (
    <div className="salary-schedule">
      {day(key + "_day", "Ngày " + label)}
      <label>
        Giờ {label}
        <CalendarField
          type="time"
          required
          value={String(d[key + "_time"])}
          onChange={(e) => update(key + "_time", e.target.value)}
        />
      </label>
    </div>
  );
  const note = (key: string, label: string) => {
    const value = String(d[key] ?? "");
    const invalid =
      /[^ -~]/.test(value) ||
      /[{}]/.test(value.replace(/\{(?:cycle_date|emp_name)\}/g, ""));
    return (
      <label>
        {label}
        <textarea
          rows={2}
          maxLength={200}
          placeholder="Nhập nội dung"
          value={value}
          aria-invalid={invalid}
          onChange={(e) => {
            update(key, e.target.value);
          }}
          ref={(el) =>
            el?.setCustomValidity(
              invalid
                ? "Nhập một dòng không dấu và chỉ dùng {cycle_date}, {emp_name}."
                : "",
            )
          }
        />
        {invalid ? (
          <small role="alert">
            Nhập một dòng không dấu, chỉ dùng biến {"{cycle_date}"} và{" "}
            {"{emp_name}"}.
          </small>
        ) : (
          value && (
            <small>
              Ghi chú hiển thị:{" "}
              {value
                .replaceAll("{cycle_date}", cycle)
                .replaceAll("{emp_name}", "Nguyen Van A")}
            </small>
          )
        )}
      </label>
    );
  };
  return (
    <fieldset className="salary-fields" disabled={busy}>
      {toggle(
        "paid_leave_allowance",
        "Được nhận phụ cấp khi xin nghỉ có lương",
        d.paid_leave_allowance
          ? ""
          : "Khi lập đề xuất phụ cấp tháng, bỏ qua nhân viên có đơn nghỉ hưởng lương đã duyệt trong kỳ.",
      )}
      {toggle(
        "taxable_night",
        "Tiền lương giờ làm đêm tính vào thu nhập chịu thuế TNCN",
        d.taxable_night
          ? ""
          : "Đánh dấu loại trừ giờ đêm khi đối soát. Thuế thực tế vẫn theo chứng từ đã xác nhận.",
      )}
      {toggle(
        "round_salary",
        "Sử dụng tổng lương làm tròn để thanh toán lương và gen QR",
      )}
      {!!d.round_salary && (
        <label>
          Đơn vị làm tròn
          <select
            value={Number(d.round_unit)}
            onChange={(e) => update("round_unit", Number(e.target.value))}
          >
            {[100, 1000, 10000].map((n) => (
              <option key={n} value={n}>
                {n.toLocaleString("vi-VN")} đồng
              </option>
            ))}
          </select>
          <small>
            Làm tròn đến mức gần nhất trên phiếu mới. Xem lại chênh lệch trước
            khi chốt.
          </small>
        </label>
      )}
      <div className="salary-schedule">
        <label>
          Khấu trừ lương trả dư mỗi kỳ
          <select
            value={mode}
            onChange={(e) => update("recovery_mode", e.target.value)}
          >
            <option value="all">Tối đa toàn bộ lương có thể trả</option>
            <option value="percent">Theo phần trăm lương</option>
            <option value="fixed">Theo số tiền cố định</option>
          </select>
        </label>
        {mode !== "all" && (
          <label>
            {percent ? "Tỷ lệ tối đa (%)" : "Số tiền tối đa (₫)"}
            <input
              key={limitKey}
              type="number"
              required
              inputMode="numeric"
              min={1}
              max={percent ? 100 : 1000000000000}
              step={1}
              value={String(limit)}
              onChange={(e) =>
                update(
                  limitKey,
                  e.target.value === "" ? "" : Number(e.target.value),
                )
              }
            />
          </label>
        )}
      </div>
      <small>
        Mức chung áp dụng cho nhân viên chưa đặt mức riêng. Mỗi người chỉ có một
        hạn mức cho tất cả khoản trả dư trong kỳ. Phần còn lại chuyển sang các
        kỳ sau. Khi lưu, hệ thống tính lại các bản nháp và giữ nguyên kỳ đã
        chốt.
      </small>
      {mode !== "all" &&
        Number.isInteger(limit) &&
        Number(limit) > 0 &&
        Number(limit) <= (percent ? 100 : 1000000000000) && (
          <small>
            Ví dụ, với 5.000.000 ₫ sau các khoản cộng, trừ khác, mức thu hồi tối
            đa là <strong>{example.toLocaleString("vi-VN")} ₫</strong> trong kỳ
            này.
          </small>
        )}
      <PersonalRecovery draft={d} update={update} />
      <label>
        Chu kỳ lương
        <select
          value={d.split ? "split" : "monthly"}
          onChange={(e) => update("split", e.target.value === "split")}
        >
          <option value="monthly">Hàng tháng</option>
          <option value="split">Hàng tháng, trả 2 lần</option>
        </select>
      </label>
      {day("start_day", "Ngày bắt đầu kỳ")}
      <p>
        {start === 1
          ? "Thời gian tính lương từ ngày đầu tiên đến ngày cuối cùng của tháng."
          : "Kỳ lương bắt đầu ngày " +
            start +
            " và kết thúc trước ngày " +
            start +
            " tháng sau. Nếu tháng thiếu ngày, dùng ngày cuối tháng."}
      </p>
      {note("payment_note", "Ghi chú chuyển khoản thanh toán lương mặc định")}
      {note("advance_note", "Ghi chú chuyển khoản ứng lương mặc định")}
      <div className="salary-help">
        Vui lòng nhập nội dung không dấu.
        <br />
        Nếu muốn thêm chu kỳ lương, vui lòng sử dụng biến {"{cycle_date}"}. Nếu
        muốn thêm tên nhân viên, vui lòng sử dụng biến {"{emp_name}"}.<br />
        Ví dụ: diem ban hang ha noi thanh toan luong {"{cycle_date}"}
        <br />
        Ghi chú hiển thị: diem ban hang ha noi thanh toan luong {cycle}
      </div>
      {toggle(
        "split",
        "Trả lương 2 lần",
        "Lần đầu tính tiền công đã duyệt từ đầu kỳ đến hết ngày đã chọn, chưa trừ thuế và bảo hiểm. Phần còn lại trả cùng phiếu lương cuối kỳ.",
      )}
      {!!d.split && (
        <>
          {day("advance_day", "Ngày tính lương lần đầu")}
          <p>
            Chủ cơ sở nhận đề xuất để đối soát. Hệ thống không tự chuyển tiền.
          </p>
        </>
      )}
      {toggle(
        "auto_send",
        "Tự động gửi phiếu lương",
        "Độc lập với thanh toán tự động — có thể bật một hoặc cả hai.",
      )}
      {!!d.auto_send && (
        <>
          {schedule("send", "gửi phiếu")}
          <p>
            Gửi trong ứng dụng cho phiếu mới đã chốt. Nhân viên có 7 ngày để xác
            nhận.
          </p>
        </>
      )}
      {toggle(
        "auto_status",
        "Tự động đổi trạng thái thanh toán lương",
        "Ngày giờ riêng, không theo lịch gửi phiếu lương ở trên — nhưng luôn diễn ra sau khi phiếu lương được xác nhận.",
      )}
      {!!d.auto_status && (
        <>
          {schedule("status", "đổi trạng thái")}
          <p>
            Phiếu đã xác nhận chuyển sang Đến hạn thanh toán. Số đã trả chỉ thay
            đổi khi có chứng từ.
          </p>
        </>
      )}
      {(!!d.auto_send || !!d.auto_status) && (
        <p>
          Lịch theo giờ Việt Nam, tính từ ngày kết thúc kỳ. Ngày không có trong
          tháng được thay bằng ngày cuối tháng.
        </p>
      )}
      <div className="os-links">
        <Link to="/payroll/company">Bảng lương công ty</Link>
        <Link to="/payroll/insurance">Cấu hình bảo hiểm</Link>
        <Link to="/payroll-config/allowance">Cấu hình phụ cấp</Link>
        <Link to="/payroll-config/fines">Hồ sơ bồi thường</Link>
      </div>
    </fieldset>
  );
}

type Limit = { mode: "percent" | "fixed"; value: number | "" };
type Person = { id: string; name: string; code: string; active: boolean };

function PersonalRecovery({ draft, update }: Pick<Props, "draft" | "update">) {
  const { me } = useWorkspace();
  const [search, setSearch] = useState("");
  const [show, setShow] = useState(false);
  const rules = (draft.recovery_overrides ?? {}) as Record<string, Limit>;
  const count = Object.keys(rules).length;
  const team = useQuery({
    queryKey: ["recovery-employees", me.branch.id],
    queryFn: () => api<Person[]>("/owner-settings/recovery-employees"),
    enabled: show || count > 0,
  });
  const people = team.data ?? [];
  const byId = new Map(people.map((p) => [p.id, p]));
  const matching = people.filter(
    (p) =>
      !rules[p.id] &&
      `${p.code} ${p.name}`
        .toLocaleLowerCase("vi")
        .includes(search.trim().toLocaleLowerCase("vi")),
  );
  function change(id: string, limit?: Limit) {
    const next = { ...rules };
    if (limit) next[id] = limit;
    else delete next[id];
    update("recovery_overrides", next);
  }
  const label = (p: Person) =>
    `${p.name} · ${p.code}${p.active ? "" : " · Đã nghỉ"}`;
  return (
    <section
      className="employee-recovery"
      aria-label="Hạn mức riêng theo nhân viên"
    >
      <div className="recovery-heading">
        <strong>Hạn mức riêng ({count})</strong>
        <Button
          variant="secondary"
          aria-expanded={show}
          onClick={() => setShow(!show)}
        >
          {show ? "Đóng danh sách" : "Thêm nhân viên"}
        </Button>
      </div>
      <small>
        Mức riêng thay thế mức chung. Chọn “Dùng mức chung” để xóa mức riêng,
        sau đó lưu cài đặt.
      </small>
      {team.error && (
        <ErrorBox error={team.error} retry={() => team.refetch()} />
      )}
      {show && (
        <div>
          <input
            aria-label="Tìm nhân viên đặt hạn mức"
            placeholder="Tìm theo tên hoặc mã nhân viên"
            type="search"
            value={search}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
            }}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="recovery-options">
            {team.isLoading ? (
              <small>Đang tải nhân viên…</small>
            ) : matching.length ? (
              matching.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => {
                    change(p.id, {
                      mode:
                        draft.recovery_mode === "fixed" ? "fixed" : "percent",
                      value:
                        draft.recovery_mode === "fixed"
                          ? Number(draft.recovery_fixed_vnd || 500000)
                          : Number(draft.recovery_percent || 20),
                    });
                    setSearch("");
                    setShow(false);
                  }}
                >
                  {label(p)}
                </button>
              ))
            ) : (
              <small>Không còn nhân viên phù hợp để thêm.</small>
            )}
          </div>
        </div>
      )}
      {Object.entries(rules).map(([id, rule]) => {
        const person = byId.get(id);
        const name = person
          ? label(person)
          : team.isLoading
            ? "Đang tải…"
            : "Không tìm thấy nhân viên";
        const percent = rule.mode === "percent";
        return (
          <div
            key={id}
            className="recovery-person"
            role="group"
            aria-label={name}
          >
            <div className="recovery-heading">
              <strong>{name}</strong>
              <Button variant="secondary" onClick={() => change(id)}>
                Dùng mức chung
              </Button>
            </div>
            <div className="salary-schedule">
              <label>
                Cách tính riêng
                <select
                  value={rule.mode}
                  onChange={(e) =>
                    change(
                      id,
                      e.target.value === "percent"
                        ? {
                            mode: "percent",
                            value: Number(draft.recovery_percent || 20),
                          }
                        : {
                            mode: "fixed",
                            value: Number(draft.recovery_fixed_vnd || 500000),
                          },
                    )
                  }
                >
                  <option value="percent">Theo phần trăm lương</option>
                  <option value="fixed">Theo số tiền cố định</option>
                </select>
              </label>
              <label>
                {percent
                  ? "Tỷ lệ riêng tối đa (%)"
                  : "Số tiền riêng tối đa (₫)"}
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  max={percent ? 100 : 1000000000000}
                  required
                  value={rule.value}
                  onChange={(e) =>
                    change(id, {
                      ...rule,
                      value:
                        e.target.value === "" ? "" : Number(e.target.value),
                    })
                  }
                />
              </label>
            </div>
          </div>
        );
      })}
    </section>
  );
}
