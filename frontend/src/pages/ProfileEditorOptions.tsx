import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Modal } from "../components";
import catalog from "./profile-catalog.json";

type PickerProps = {
  label: string;
  name: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  searchable?: boolean;
  disabled?: boolean;
};

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d");

export function ProfilePicker({
  label,
  name,
  value,
  options,
  onChange,
  searchable,
  disabled,
}: PickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const shown = options.filter((option) =>
    normalize(option).includes(normalize(search.trim())),
  );
  return (
    <>
      <input type="hidden" name={name} value={value} />
      <button
        type="button"
        className="ma-editor-picker"
        disabled={disabled}
        aria-label={value ? `${label}: ${value}` : label}
        aria-haspopup="dialog"
        onClick={() => {
          setSearch("");
          setOpen(true);
        }}
      >
        <span>
          <small>{label}</small>
          <strong>{value || "Chọn"}</strong>
        </span>
        <ChevronDown size={20} aria-hidden="true" />
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={label}
        description={null}
        className="ma-editor-options"
      >
        {searchable && (
          <label className="ma-editor-search">
            <Search size={17} aria-hidden="true" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Tìm theo tên"
              placeholder="Tìm theo tên"
            />
          </label>
        )}
        <div className="ma-editor-options-list">
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              Bỏ lựa chọn
            </button>
          )}
          {shown.map((option) => (
            <button
              type="button"
              key={option}
              aria-pressed={option === value}
              onClick={() => {
                onChange(option);
                setOpen(false);
              }}
            >
              {option}
            </button>
          ))}
          {!shown.length && <p>Không tìm thấy kết quả.</p>}
        </div>
      </Modal>
    </>
  );
}

export function ProfileChoice(
  props: Omit<PickerProps, "value" | "onChange"> & { initial: string },
) {
  const [value, setValue] = useState(props.initial);
  return <ProfilePicker {...props} value={value} onChange={setValue} />;
}

export function ProfileAddress({
  title,
  prefix,
  initial,
}: {
  title: string;
  prefix: string;
  initial: (key: string) => string;
}) {
  const [province, setProvince] = useState(initial(prefix + "province"));
  const [ward, setWard] = useState(initial(prefix + "ward"));
  const wards =
    catalog.provinces.find((item) => item.name === province)?.wards ?? [];
  return (
    <section className="ma-editor-address">
      <h2>{title}</h2>
      <ProfilePicker
        label="Tỉnh/thành phố"
        name={prefix + "province"}
        value={province}
        options={catalog.provinces.map((item) => item.name)}
        searchable
        onChange={(picked) => {
          if (picked !== province) setWard("");
          setProvince(picked);
        }}
      />
      <ProfilePicker
        label="Xã/phường"
        name={prefix + "ward"}
        value={ward}
        options={wards}
        searchable
        disabled={!wards.length}
        onChange={setWard}
      />
      <label>
        Số nhà, tên đường
        <input
          name={prefix + "address"}
          defaultValue={initial(prefix + "address")}
          maxLength={240}
        />
      </label>
    </section>
  );
}
