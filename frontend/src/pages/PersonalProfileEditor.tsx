import { useState } from "react";
import { Modal, Form, Field, Button } from "../components";
import { api } from "../api";
import catalog from "./profile-catalog.json";

type Spec = [string, string, string?, string[]?];
export const profileSections: Record<string, { key: string; fields: Spec[] }> =
  {
    "Thông tin cơ bản": {
      key: "basic",
      fields: [
        ["last_name", "Họ", "required"],
        ["first_name", "Tên", "required"],
        ["email", "Email", "email"],
        ["phone", "Số điện thoại", "tel"],
        ["birth_date", "Ngày sinh", "date"],
        [
          "gender",
          "Giới tính",
          "select",
          ["Nam", "Nữ", "Khác", "Chưa cung cấp"],
        ],
        ["bank", "Ngân hàng"],
        ["bank_account", "Số tài khoản ngân hàng"],
        ["province", "Tỉnh/thành thường trú", "required"],
        ["ward", "Phường/xã thường trú", "required"],
        ["address", "Địa chỉ thường trú", "required"],
        ["current_province", "Tỉnh/thành nơi ở hiện tại", "required"],
        ["current_ward", "Phường/xã nơi ở hiện tại", "required"],
        ["current_address", "Địa chỉ nơi ở hiện tại", "required"],
      ],
    },
    "Thông tin định danh": {
      key: "identity",
      fields: [
        ["identity_number", "Số CCCD"],
        ["identity_date", "Ngày cấp CCCD", "date"],
      ],
    },
    "Thông tin thêm": {
      key: "additional",
      fields: [
        ["emergency_phone", "Số điện thoại khẩn cấp", "tel"],
        [
          "marital_status",
          "Tình trạng hôn nhân",
          "select",
          ["Chưa kết hôn", "Kết hôn", "Góa", "Ly hôn/Ly thân"],
        ],
        ["ethnicity", "Dân tộc"],
        ["religion", "Tôn giáo"],
      ],
    },
    "Thông tin công việc": {
      key: "work",
      fields: [
        ["position", "Chức vụ"],
        ["department", "Bộ phận"],
        [
          "work_form",
          "Loại nhân viên",
          "select",
          ["Toàn thời gian", "Bán thời gian"],
        ],
        ["join_date", "Ngày gia nhập", "date"],
        ["level", "Level"],
      ],
    },
    "Chấm công": {
      key: "attendance",
      fields: [["attendance_note", "Ghi chú chấm công", "textarea"]],
    },
    "Giấy tờ đính kèm": {
      key: "documents",
      fields: [["documents_note", "Ghi chú giấy tờ", "textarea"]],
    },
    "Hợp đồng": {
      key: "contract",
      fields: [["contract_note", "Ghi chú hợp đồng", "textarea"]],
    },
    "Cấu hình lương": {
      key: "salary",
      fields: [["salary_note", "Ghi chú cấu hình lương", "textarea"]],
    },
    "Thuế, bảo hiểm": {
      key: "tax",
      fields: [
        [
          "foreign_worker",
          "Người lao động nước ngoài",
          "select",
          ["Có", "Không"],
        ],
        ["insurance", "Tham gia bảo hiểm", "select", ["Có", "Không"]],
        ["insurance_salary", "Lương đóng bảo hiểm", "number"],
        ["tax_participation", "Tham gia đóng thuế", "select", ["Có", "Không"]],
        ["tax_method", "Phương thức tính thuế"],
        ["dependants", "Người phụ thuộc", "number"],
        ["tax_code", "Mã số thuế"],
        ["tax_date", "Ngày cấp", "date"],
        ["tax_address", "Địa chỉ đăng ký thuế"],
      ],
    },
  };
export function PersonalProfileEditor({
  title,
  values,
  version,
  name,
  onClose,
  onSaved,
}: {
  title: string;
  values: Record<string, string | number | null>;
  version: number;
  name: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const section = profileSections[title];
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      section.fields.map(([key]) => [
        key,
        String(
          values[key] ??
            (key === "last_name"
              ? name.split(" ")[0]
              : key === "first_name"
                ? name.split(" ").slice(1).join(" ")
                : ""),
        ),
      ]),
    ),
  );
  const [saved, setSaved] = useState(false);
  return (
    <Modal
      open
      wide
      title={`Cập nhật ${title.toLocaleLowerCase("vi")}`}
      description={null}
      className="personal-editor"
      onClose={onClose}
    >
      <Form
        label={saved ? "Đã lưu" : "Lưu"}
        disabled={saved}
        footer={
          <Button variant="secondary" onClick={onClose}>
            Quay lại
          </Button>
        }
        onSubmit={async () => {
          await api(`/account/profile/${section.key}`, "PUT", {
            version,
            values: draft,
          });
          setSaved(true);
          await onSaved();
          onClose();
        }}
      >
        {["attendance", "documents", "contract", "salary"].includes(
          section.key,
        ) && (
          <p className="personal-editor-note">
            Lưu ghi chú vào hồ sơ cá nhân. Thiết lập chấm công, giấy tờ, hợp
            đồng và tính lương được quản lý tại từng mục nghiệp vụ.
          </p>
        )}
        <div className="personal-editor-grid">
          {section.fields.map(([key, label, type, options]) => (
            <Field
              key={key}
              label={`${label}${section.key === "basic" && !["bank", "bank_account"].includes(key) ? " *" : ""}`}
            >
              {type === "select" ? (
                <select
                  name={key}
                  value={draft[key]}
                  required={section.key === "basic"}
                  onChange={(e) =>
                    setDraft({ ...draft, [key]: e.target.value })
                  }
                >
                  <option value="">Chọn</option>
                  {options?.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : type === "textarea" ? (
                <textarea
                  name={key}
                  maxLength={500}
                  value={draft[key]}
                  onChange={(e) =>
                    setDraft({ ...draft, [key]: e.target.value })
                  }
                />
              ) : (
                <input
                  name={key}
                  type={
                    ["email", "tel", "date", "number"].includes(type || "")
                      ? type
                      : "text"
                  }
                  min={type === "number" ? 0 : undefined}
                  maxLength={500}
                  required={
                    section.key === "basic" &&
                    !["bank", "bank_account"].includes(key)
                  }
                  list={
                    key.endsWith("province")
                      ? "personal-provinces"
                      : key === "bank"
                        ? "personal-banks"
                        : undefined
                  }
                  value={draft[key]}
                  onChange={(e) =>
                    setDraft({ ...draft, [key]: e.target.value })
                  }
                />
              )}
            </Field>
          ))}
        </div>
        <datalist id="personal-provinces">
          {catalog.provinces.map((p) => (
            <option key={p.name} value={p.name} />
          ))}
        </datalist>
      </Form>
    </Modal>
  );
}
