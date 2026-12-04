import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ImagePlus } from "lucide-react";
import { api } from "../api";
import { Button, ErrorBox, Field, Form, Loading, Modal } from "../components";
import { DateInput } from "../DateInput";
import { readBase64 } from "./employee-record-utils";
import "./identity-editor.css";
type Image = { mime: string; base64: string };
type Identity = {
  version: number;
  identity_type: "cccd" | "passport";
  identity_number: string;
  identity_date: string;
  front: Image | null;
  back: Image | null;
};
export function IdentityEditor({
  endpoint,
  onClose,
  onSaved,
}: {
  endpoint: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ["private-identity", endpoint],
    queryFn: () => api<Identity>(endpoint),
    gcTime: 0,
    staleTime: 0,
  });
  return (
    <Modal
      open
      title="Giấy tờ tùy thân"
      description={null}
      className="identity-editor"
      dismissible={!busy}
      onClose={onClose}
    >
      {query.isLoading ? (
        <Loading />
      ) : query.error ? (
        <ErrorBox error={query.error} retry={() => query.refetch()} />
      ) : (
        query.data && (
          <IdentityForm
            busy={busy}
            setBusy={setBusy}
            initial={query.data}
            endpoint={endpoint}
            onClose={onClose}
            onSaved={onSaved}
          />
        )
      )}
    </Modal>
  );
}
function IdentityForm({
  busy,
  setBusy,
  initial,
  endpoint,
  onClose,
  onSaved,
}: {
  busy: boolean;
  setBusy: (value: boolean) => void;
  initial: Identity;
  endpoint: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [type, setType] = useState(initial.identity_type),
    [images, setImages] = useState<{ front?: string; back?: string }>({}),
    [error, setError] = useState<unknown>(null);
  const [imageTypes, setImageTypes] = useState<Record<string, string>>({});
  const [reading, setReading] = useState(false);
  const [number, setNumber] = useState(initial.identity_number),
    [date, setDate] = useState(initial.identity_date);
  const sides =
    type === "cccd" ? (["front", "back"] as const) : (["front"] as const);
  return (
    <Form
      label="Lưu"
      disabled={busy || reading || !!error}
      footer={
        <Button variant="secondary" disabled={busy} onClick={onClose}>
          Quay lại
        </Button>
      }
      onSubmit={async () => {
        setBusy(true);
        try {
          await api(endpoint, "PUT", {
            version: initial.version,
            identity_type: type,
            identity_number: number,
            identity_date: date,
            ...images,
          });
          await onSaved();
          onClose();
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy} className="identity-fields">
        <div>
          <label>Giấy tờ tùy thân</label>
          <div className="identity-type" role="group" aria-label="Loại giấy tờ">
            {(
              [
                ["cccd", "CCCD"],
                ["passport", "Hộ chiếu"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={type === key}
                onClick={() => {
                  if (key !== type) {
                    setType(key);
                    setImages({});
                    setNumber("");
                    setError(null);
                  }
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="identity-columns">
          <Field label={type === "cccd" ? "Số CCCD" : "Số hộ chiếu"}>
            <input
              required
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              inputMode={type === "cccd" ? "numeric" : "text"}
              pattern={type === "cccd" ? "[0-9]{12}" : "[A-Za-z0-9]{5,20}"}
              maxLength={type === "cccd" ? 12 : 20}
              placeholder={
                type === "cccd" ? "Nhập số cccd" : "Nhập số hộ chiếu"
              }
            />
          </Field>
          <Field
            label={type === "cccd" ? "Ngày cấp CCCD" : "Ngày cấp hộ chiếu"}
          >
            <DateInput
              value={date}
              onValueChange={setDate}
              required
              max={new Date(Date.now() + 7 * 3600000)
                .toISOString()
                .slice(0, 10)}
              placeholder="Chọn ngày"
            />
          </Field>
        </div>
        <div className="identity-columns">
          {sides.map((side) => {
            const stored =
              initial.identity_type === type ? initial[side] : null;
            const content = images[side];
            const src = content
              ? `data:${imageTypes[side] || "image/jpeg"};base64,${content}`
              : stored
                ? `data:${stored.mime};base64,${stored.base64}`
                : null;
            const label =
              type === "passport"
                ? "Trang thông tin hộ chiếu"
                : side === "front"
                  ? "Mặt trước căn cước công dân"
                  : "Mặt sau căn cước công dân";
            return (
              <label className="identity-upload" key={`${type}-${side}`}>
                <input
                  className="sr-only"
                  aria-label={label}
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const control = e.currentTarget;
                    setReading(true);
                    try {
                      if (
                        file.size > 300000 ||
                        !["image/jpeg", "image/png"].includes(file.type)
                      )
                        throw new Error("Chọn ảnh JPEG/PNG tối đa 300 KB.");
                      const data = await readBase64(file);
                      setImages((prev) => ({ ...prev, [side]: data }));
                      setImageTypes((prev) => ({ ...prev, [side]: file.type }));
                      setError(null);
                    } catch (error) {
                      setError(error);
                    } finally {
                      setReading(false);
                      control.value = "";
                    }
                  }}
                />
                {src ? <img src={src} alt={label} /> : <ImagePlus size={34} />}
                <span>{src ? `Thay ảnh · ${label}` : label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      {!!error && <ErrorBox error={error} />}
    </Form>
  );
}
