import { DateInput } from "../DateInput";
import { useEffect, useState } from "react";
import { EmployeeEmailStatus, type EmailDelivery } from "./EmployeeEmailStatus";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import { useWorkspace } from "../workspace";
import {
  loadCatalog,
  readBase64,
  type EmployeeRecord,
} from "./employee-record-utils";

export function ReferenceAdd({
  kind,
  onCreated,
}: {
  onCreated?: (id: string) => void;
  kind: "department" | "level" | "position";
}) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="employee-reference-add">
      <Button variant="secondary" onClick={() => setOpen(!open)}>
        Tạo{" "}
        {kind === "department"
          ? "bộ phận"
          : kind === "position"
            ? "chức vụ"
            : "level"}
      </Button>
      {open && (
        <div>
          <input
            aria-label={`Tên ${kind}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            placeholder="Nhập tên"
          />
          <Button
            disabled={busy || name.trim().length < 2}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                const created = await api<{ id: string }>(
                  kind === "department" ? "/departments" : "/catalog",
                  "POST",
                  kind === "department"
                    ? { name }
                    : { kind, name, description: "" },
                );
                await client.invalidateQueries({
                  queryKey: ["employee-record-references"],
                });
                if (kind === "position")
                  void client.invalidateQueries({ queryKey: ["catalog", kind] });
                onCreated?.(created.id);
                setName("");
                setOpen(false);
              } catch (e) {
                setError(e);
              } finally {
                setBusy(false);
              }
            }}
          >
            Tạo
          </Button>
          {!!error && <ErrorBox error={error} />}
        </div>
      )}
    </div>
  );
}

export function EmployeeRecordForm({
  focusField,
  employeeId,
  employment,
  onClose,
  onSaved,
}: {
  focusField?: string;
  employeeId?: string;
  employment: "permanent" | "probation";
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { me } = useWorkspace();
  const [documentType, setDocumentType] = useState("cccd");
  const requireIdentity = !!me.branch.require_identity;
  const data = useQuery({
    queryKey: ["employee-record", employeeId],
    queryFn: () => api<EmployeeRecord>(`/employee-records/${employeeId}`),
    enabled: !!employeeId,
  });
  const refs = useQuery({
    queryKey: ["employee-record-references", me.branch.id],
    queryFn: async () => {
      const [departments, positions, levels] = await Promise.all([
        api<{ id: string; name: string; active: boolean }[]>("/departments"),
        loadCatalog("position"),
        loadCatalog("level"),
      ]);
      return {
        departments: departments.filter((d) => d.active),
        positions,
        levels,
      };
    },
  });
  useEffect(() => {
    if (!focusField || !data.data || refs.isLoading) return;
    const frame = requestAnimationFrame(() => {
      const input = document.querySelector<HTMLInputElement>(
        `.employee-record-form [name="${focusField}"]`,
      );
      input?.scrollIntoView({ block: "center" });
      input?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusField, data.data, refs.isLoading]);
  const [images, setImages] = useState<{ front?: string; back?: string }>({});
  const [imageError, setImageError] = useState<unknown>(null);
  const [delivery, setDelivery] = useState<EmailDelivery | null>(null);
  const p = data.data?.personal || {};
  const defaultText = (key: string, fallback = "") =>
    String(p[key] ?? fallback);
  return (
    <Modal
      open
      wide
      title={
        employeeId
          ? "Cập nhật hồ sơ nhân viên"
          : `Thêm mới nhân viên ${employment === "probation" ? "thử việc" : "chính thức"}`
      }
      onClose={onClose}
    >
      <div className="employee-record-form">
        {delivery ? (
          <div className="employee-invitation-result">
            <h2>Đã thêm nhân viên thành công</h2>
            <EmployeeEmailStatus delivery={delivery} />
            <Button onClick={onClose}>Đóng</Button>
          </div>
        ) : (
          <>
            {refs.isLoading || (employeeId && data.isLoading) ? (
              <Loading label="Đang tải hồ sơ và danh mục…" />
            ) : refs.error || data.error ? (
              <ErrorBox
                error={refs.error || data.error}
                retry={() => {
                  void refs.refetch();
                  if (employeeId) void data.refetch();
                }}
              />
            ) : (
              <Form
                label="Lưu nhân viên"
                disabled={!!imageError}
                footer={
                  <>
                    <label className="checkbox">
                      <input type="checkbox" required /> Tôi xác nhận thông tin
                      nhân viên chính xác và có quyền lưu hồ sơ này.
                    </label>
                    <Button variant="secondary" onClick={onClose}>
                      Quay lại
                    </Button>
                  </>
                }
                onSubmit={async (f) => {
                  const get = (key: string) => String(f.get(key) || "");
                  const personal = {
                    last_name: get("last_name"),
                    first_name: get("first_name"),
                    email: get("email"),
                    phone: get("phone"),
                    join_date: get("join_date"),
                    birth_date: get("birth_date") || null,
                    gender: get("gender"),
                    work_form: get("work_form"),
                    official_salary: Number(f.get("official_salary") || 0),
                    kpi_salary: Number(f.get("kpi_salary") || 0),
                    salary_accounting: get("salary_accounting"),
                    province: get("province"),
                    ward: get("ward"),
                    address: get("address"),
                    bank: get("bank"),
                    bank_account: get("bank_account"),
                    ...(!employeeId ? { identity_type: documentType } : {}),
                    identity_number: employeeId
                      ? defaultText("identity_number")
                      : get("identity_number"),
                    identity_date:
                      (employeeId
                        ? defaultText("identity_date")
                        : get("identity_date")) || null,
                    probation_basis: get("probation_basis"),
                    probation_end: get("probation_end") || null,
                    probation_salary_type: get("probation_salary_type"),
                    probation_salary: Number(f.get("probation_salary") || 0),
                    auto_complete_probation: false,
                  };
                  const record = data.data;
                  const saved = await api<{ email_delivery?: EmailDelivery }>(
                    "/employee-records" + (employeeId ? `/${employeeId}` : ""),
                    employeeId ? "PUT" : "POST",
                    {
                      code: get("code"),
                      name: `${personal.last_name} ${personal.first_name}`,
                      department_id: get("department_id"),
                      position_id: get("position_id"),
                      level_id: get("level_id") || null,
                      employment_status: get("employment_status"),
                      personal,
                      weekly_minutes: Number(f.get("weekly")) * 60,
                      target_minutes: Number(f.get("target")) * 60,
                      skills: record?.skills || [],
                      ...(record ? { version: record.version } : {}),
                      ...(images.front ? { identity_front: images.front } : {}),
                      ...(images.back ? { identity_back: images.back } : {}),
                    },
                  );
                  await onSaved();
                  if (saved.email_delivery) setDelivery(saved.email_delivery);
                  else onClose();
                }}
              >
                <div className="employee-record-code">
                  <Field label="Mã nhân viên">
                    <input
                      name="code"
                      defaultValue={data.data?.code}
                      pattern="[A-Za-z0-9_-]+"
                      maxLength={40}
                      placeholder="Để trống để tạo mã NV tự động"
                    />
                  </Field>
                  <small>
                    Mã tự sinh theo chi nhánh, không trùng với nhân viên hiện
                    có.
                  </small>
                </div>
                <div className="form-grid">
                  <Field label="Họ nhân viên *">
                    <input
                      name="last_name"
                      required
                      maxLength={80}
                      defaultValue={defaultText(
                        "last_name",
                        data.data?.name.split(" ").slice(0, -1).join(" ") || "",
                      )}
                    />
                  </Field>
                  <Field label="Tên nhân viên *">
                    <input
                      name="first_name"
                      required
                      maxLength={80}
                      defaultValue={defaultText(
                        "first_name",
                        data.data?.name.split(" ").slice(-1).join(" ") || "",
                      )}
                    />
                  </Field>
                  <Field label="Email *">
                    <input
                      name="email"
                      type="email"
                      required
                      maxLength={120}
                      defaultValue={defaultText("email")}
                    />
                  </Field>
                  <Field label="Số điện thoại *">
                    <input
                      name="phone"
                      type="tel"
                      required
                      maxLength={20}
                      defaultValue={defaultText("phone")}
                    />
                  </Field>
                  <Field label="Ngày gia nhập công ty *">
                    <DateInput
                      name="join_date"
                      required
                      defaultValue={defaultText(
                        "join_date",
                        new Date(Date.now() + 7 * 3600000)
                          .toISOString()
                          .slice(0, 10),
                      )}
                    />
                  </Field>
                  <div>
                    <Field label="Chức vụ *">
                      <select
                        name="position_id"
                        required
                        defaultValue={data.data?.position_id || ""}
                      >
                        <option value="">Chọn chức vụ</option>
                        {refs.data?.positions.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <ReferenceAdd kind="position" />
                  </div>
                  <Field label="Chi nhánh *">
                    <input readOnly value={me.branch.name} />
                  </Field>
                  <div>
                    <Field label="Bộ phận *">
                      <select
                        name="department_id"
                        required
                        defaultValue={data.data?.department_id || ""}
                      >
                        <option value="">Chọn bộ phận</option>
                        {refs.data?.departments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <ReferenceAdd kind="department" />
                  </div>
                  <div>
                    <Field label="Level">
                      <select
                        name="level_id"
                        defaultValue={data.data?.level_id || ""}
                      >
                        <option value="">Chọn level</option>
                        {refs.data?.levels.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <ReferenceAdd kind="level" />
                  </div>
                  <Field label="Loại nhân viên *">
                    <select
                      name="employment_status"
                      defaultValue={
                        data.data?.employment_status === "probation"
                          ? "probation"
                          : employment
                      }
                    >
                      <option value="permanent">Nhân viên chính thức</option>
                      <option value="probation">Nhân viên thử việc</option>
                    </select>
                  </Field>
                  <Field label="Hình thức làm việc *">
                    <select
                      name="work_form"
                      defaultValue={defaultText("work_form", "FULLTIME")}
                    >
                      <option value="FULLTIME">FULLTIME</option>
                      <option value="PARTTIME">PARTTIME</option>
                    </select>
                  </Field>
                  <Field label="Kiểu hạch toán lương">
                    <input
                      name="salary_accounting"
                      maxLength={120}
                      defaultValue={defaultText(
                        "salary_accounting",
                        "Theo chi nhánh chấm công",
                      )}
                    />
                  </Field>
                  <Field label="Mức lương chính thức *">
                    <input
                      name="official_salary"
                      type="number"
                      min={0}
                      max={1000000000000}
                      step={1}
                      placeholder="0"
                      defaultValue={defaultText("official_salary")}
                      required={Number(defaultText("official_salary")) !== 0}
                    />
                  </Field>
                  <Field label="Mức lương KPI">
                    <input
                      name="kpi_salary"
                      type="number"
                      min={0}
                      max={1000000000000}
                      step={1}
                      placeholder="0"
                      defaultValue={defaultText("kpi_salary")}
                    />
                  </Field>
                  <Field label="Ngày sinh">
                    <DateInput
                      name="birth_date"
                      defaultValue={defaultText("birth_date")}
                    />
                  </Field>
                  <Field label="Giới tính *">
                    <select
                      name="gender"
                      required
                      defaultValue={defaultText("gender")}
                    >
                      <option value="">Chọn giới tính</option>
                      {["Nam", "Nữ", "Khác"].map((g) => (
                        <option key={g}>{g}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Tỉnh/thành phố">
                    <input
                      name="province"
                      maxLength={80}
                      defaultValue={defaultText("province")}
                    />
                  </Field>
                  <Field label="Xã/phường">
                    <input
                      name="ward"
                      maxLength={80}
                      defaultValue={defaultText("ward")}
                    />
                  </Field>
                  <Field label="Số nhà, tên đường">
                    <input
                      name="address"
                      maxLength={240}
                      defaultValue={defaultText("address")}
                    />
                  </Field>
                  <Field label="Ngân hàng">
                    <input
                      name="bank"
                      maxLength={80}
                      defaultValue={defaultText("bank")}
                      placeholder="Tên ngân hàng"
                    />
                  </Field>
                  <Field label="Số tài khoản ngân hàng">
                    <input
                      name="bank_account"
                      maxLength={40}
                      defaultValue={defaultText("bank_account")}
                    />
                  </Field>
                  {!employeeId && (
                    <>
                      <Field label="Loại giấy tờ">
                        <select
                          value={documentType}
                          onChange={(e) => {
                            setDocumentType(e.target.value);
                            setImages({});
                          }}
                        >
                          <option value="cccd">CCCD</option>
                          <option value="passport">Hộ chiếu</option>
                        </select>
                      </Field>
                      <Field
                        label={
                          (documentType === "cccd"
                            ? "Số CCCD"
                            : "Số hộ chiếu") + (requireIdentity ? " *" : "")
                        }
                      >
                        <input
                          key={documentType}
                          name="identity_number"
                          required={requireIdentity}
                          pattern={
                            requireIdentity
                              ? documentType === "cccd"
                                ? "[0-9]{12}"
                                : "[A-Za-z0-9]{5,20}"
                              : undefined
                          }
                          title={
                            documentType === "cccd"
                              ? "12 chữ số"
                              : "5–20 chữ cái hoặc chữ số"
                          }
                          maxLength={20}
                          defaultValue={defaultText("identity_number")}
                        />
                      </Field>
                      <Field label="Ngày cấp giấy tờ">
                        <DateInput
                          name="identity_date"
                          defaultValue={defaultText("identity_date")}
                        />
                      </Field>
                      {(["front", "back"] as const)
                        .filter(
                          (side) => side === "front" || documentType === "cccd",
                        )
                        .map((side) => (
                          <Field
                            key={side}
                            label={`Ảnh ${documentType === "cccd" ? "CCCD" : "hộ chiếu"} mặt ${side === "front" ? "trước" : "sau"} (PNG/JPEG, tối đa 300 KB)`}
                          >
                            <input
                              type="file"
                              accept="image/png,image/jpeg"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                setImageError(null);
                                if (file.size > 300000) {
                                  setImageError(
                                    new Error("Mỗi ảnh tối đa 300 KB."),
                                  );
                                  e.target.value = "";
                                  return;
                                }
                                try {
                                  setImages((prev) => ({
                                    ...prev,
                                    [side]: undefined,
                                  }));
                                  const content = await readBase64(file);
                                  setImages((prev) => ({
                                    ...prev,
                                    [side]: content,
                                  }));
                                } catch (error) {
                                  setImageError(error);
                                }
                              }}
                            />
                          </Field>
                        ))}
                    </>
                  )}
                  <Field label="Giờ mục tiêu / tuần">
                    <input
                      name="target"
                      type="number"
                      min={1}
                      max={168}
                      required
                      defaultValue={(data.data?.target_minutes || 1920) / 60}
                    />
                  </Field>
                  <Field label="Giới hạn giờ / tuần">
                    <input
                      name="weekly"
                      type="number"
                      min={1}
                      max={168}
                      required
                      defaultValue={(data.data?.weekly_minutes || 2400) / 60}
                    />
                  </Field>
                </div>
                <details open={employment === "probation"}>
                  <summary>Thông tin thử việc</summary>
                  <div className="form-grid">
                    <Field label="Thử việc theo">
                      <input
                        name="probation_basis"
                        defaultValue={defaultText(
                          "probation_basis",
                          "Thử việc theo khoảng thời gian",
                        )}
                        maxLength={120}
                      />
                    </Field>
                    <Field label="Ngày kết thúc thử việc">
                      <DateInput
                        name="probation_end"
                        defaultValue={defaultText("probation_end")}
                      />
                    </Field>
                    <Field label="Kiểu tính lương thử việc">
                      <input
                        name="probation_salary_type"
                        defaultValue={defaultText(
                          "probation_salary_type",
                          "Mức lương thử việc",
                        )}
                        maxLength={120}
                      />
                    </Field>
                    <Field label="Mức lương thử việc">
                      <input
                        type="number"
                        name="probation_salary"
                        min={0}
                        max={1000000000000}
                        placeholder="0"
                        defaultValue={defaultText("probation_salary")}
                      />
                    </Field>
                  </div>
                  <small>
                    Chuyển chính thức được thực hiện qua hồ sơ; chưa bật tự động
                    hoàn thành thử việc.
                  </small>
                </details>
                {!!imageError && <ErrorBox error={imageError} />}
                <p className="employee-salary-note">
                  PARTTIME theo giờ, FULLTIME theo tháng. Mức lương lớn hơn 0
                  tạo đơn giá từ ngày gia nhập; mức 0 không tạo đơn giá. Lương
                  KPI được lưu ở hồ sơ. Không ghi đè đơn giá đã có hoặc kỳ lương
                  đã chốt.
                </p>
              </Form>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
