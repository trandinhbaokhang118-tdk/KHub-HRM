import { CalendarField } from "../CalendarField";
import { clock12 } from "./shift-time";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { localInput } from "../time";
import { AlertTriangle, ImagePlus } from "lucide-react";
import { Field } from "../components";
import { useWorkspace } from "../workspace";
import { clock, date, dayKey } from "../time";
import type { Approval } from "../types";
export function AttendanceApprovalFields({ item }: { item: Approval }) {
  const { me } = useWorkspace();
  const [convert, setConvert] = useState(false);
  const [overtime, setOvertime] = useState(false);
  const policy = useQuery({
    queryKey: ["attendance-device-policy", me.branch.id],
    queryFn: () =>
      api<{ allow_schedule_conversion?: boolean }>("/attendance-device/policy"),
  });
  return (
    <div className="attendance-approval-fields">
      <div className="aaf-grid">
        <Field label="Chọn chi nhánh *">
          <select disabled value={me.branch.id}>
            <option value={me.branch.id}>{me.branch.name}</option>
          </select>
        </Field>
        <Field label="Chọn ngày bổ sung *">
          <input type="date" readOnly value={dayKey(item.start_at)} />
        </Field>
      </div>
      <Field label="Ca áp dụng *">
        <select disabled value="request">
          <option value="request">
            {item.label} [{clock(item.start_at)}–{clock(item.end_at)}]
          </option>
        </select>
      </Field>
      <label className="aaf-toggle">
        <input
          type="checkbox"
          role="switch"
          name="overtime"
          checked={overtime}
          onChange={(e) => setOvertime(e.target.checked)}
          aria-controls="attendance-overtime-fields"
          aria-expanded={overtime}
        />
        Tăng ca
      </label>
      {overtime && (
        <div id="attendance-overtime-fields" className="aaf-overtime">
          <div className="aaf-grid">
            <Field label="Chọn kiểu tính lương *">
              <select
                name="overtime_pay_type"
                defaultValue="percentage"
                required
              >
                <option value="percentage">Phần trăm lương</option>
              </select>
            </Field>
            <Field label="Phần trăm lương *">
              <div className="aaf-percent">
                <input
                  aria-label="Phần trăm lương"
                  name="overtime_percent"
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  defaultValue={100}
                  required
                />
                <span>%</span>
              </div>
            </Field>
          </div>
          <label className="aaf-toggle">
            <input
              type="checkbox"
              name="overtime_taxable"
              role="switch"
              defaultChecked
            />
            Tính vào thu nhập chịu thuế TNCN
          </label>
          <small>
            Áp dụng cho toàn bộ khoảng công được duyệt của đề nghị này. Hệ số
            tăng ca thay hệ số lương chung cho khoảng công này; không cộng
            chồng. Chỉ phân loại TNCN, chưa tự tính thuế.
          </small>
        </div>
      )}
      <div className="aaf-grid">
        <Field label="Giờ bắt đầu *">
          <input readOnly value={clock12(localInput(item.start_at).slice(11))} />
        </Field>
        <Field label="Giờ kết thúc *">
          <input readOnly value={clock12(localInput(item.end_at).slice(11))} />
        </Field>
      </div>
      {dayKey(item.start_at) !== dayKey(item.end_at) && (
        <p className="aaf-overnight">
          Kết thúc ngày {date(item.end_at)} · Ca qua ngày
        </p>
      )}
      <p className="aaf-note">
        <AlertTriangle size={19} />
        Giờ công được ghi nhận sau khi hoàn tất duyệt. Quy đổi giờ chỉ có hiệu
        lực khi cơ sở cho phép, có giải trình và được duyệt ở bước cuối.
      </p>
      <Field label="Nhân viên cần bổ sung *">
        <div className="aaf-employee">
          <span>
            {item.name} · {me.branch.name}
          </span>
        </div>
      </Field>
      <Field label="Ghi chú của nhân viên">
        <textarea
          readOnly
          value={item.reason || ""}
          placeholder="Không có ghi chú"
        />
      </Field>
      {policy.data?.allow_schedule_conversion && (
        <>
          <label className="aaf-toggle">
            <input
              type="checkbox"
              name="convert_hours"
              checked={convert}
              onChange={(e) => setConvert(e.target.checked)}
            />
            Quy đổi giờ qua duyệt ngoại lệ
          </label>
          {convert && (
            <>
              <div className="aaf-grid">
                <Field label="Bắt đầu được chấp nhận *">
                  <CalendarField
                    type="datetime-local"
                    name="approved_start_at"
                    required
                    defaultValue={localInput(item.start_at)}
                  />
                </Field>
                <Field label="Kết thúc được chấp nhận *">
                  <CalendarField
                    type="datetime-local"
                    name="approved_end_at"
                    required
                    defaultValue={localInput(item.end_at)}
                  />
                </Field>
              </div>
              <p className="aaf-note">
                Giữ nguyên giờ gốc. Khoảng giờ này chỉ dùng sau duyệt cuối; cần
                giải trình ít nhất 10 ký tự.
              </p>
            </>
          )}
        </>
      )}
      <Field label="Ghi chú duyệt *">
        <textarea
          name="reason"
          required
          maxLength={2000}
          placeholder="Nhập ghi chú duyệt"
        />
      </Field>
      <div className="aaf-images">
        <strong>Ảnh</strong>
        <div>
          <ImagePlus size={28} />
        </div>
        <small>Đề nghị này chưa hỗ trợ ảnh đính kèm.</small>
      </div>
      <label className="aaf-toggle">
        <input type="checkbox" role="switch" disabled />
        Phạt quên check-in
      </label>
      <label className="aaf-toggle">
        <input type="checkbox" role="switch" disabled />
        Phạt quên check-out
      </label>
      <small className="aaf-muted">
        Không tự động phát sinh tiền phạt hoặc khấu trừ lương khi duyệt công.
      </small>
    </div>
  );
}
