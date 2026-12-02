import { useState } from "react";
import { Modal, Form, Field, Button } from "../components";
import { api } from "../api";
import catalog from "./profile-catalog.json";

import { profileSections } from "./personal-profile-fields";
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
