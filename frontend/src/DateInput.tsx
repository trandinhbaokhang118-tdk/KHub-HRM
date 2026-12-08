import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import { CalendarDays } from "lucide-react";
import { CalendarPicker } from "./CalendarField";

type Props = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};
function parse(text: string) {
  const parts = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  const value = parts ? `${parts[3]}-${parts[2]}-${parts[1]}` : text;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const [y, m, d] = value.split("-").map(Number),
    date = new Date(y, m - 1, d);
  return date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
    ? value
    : "";
}
const display = (value: string) =>
  value ? value.split("-").reverse().join("/") : "";
export function DateInput({
  value,
  defaultValue = "",
  onValueChange,
  name,
  min = "1900-01-01",
  max = "2100-12-31",
  id,
  required,
  disabled,
  ...props
}: Props) {
  const [local, setLocal] = useState(defaultValue);
  const current = value ?? local;
  const [text, setText] = useState(display(current));
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setText(display(current));
    input.current?.setCustomValidity("");
  }, [current]);
  function update(textValue: string) {
    setText(textValue);
    const parsed = parse(textValue),
      valid =
        !textValue ||
        (parsed && parsed >= String(min) && parsed <= String(max));
    input.current?.setCustomValidity(
      valid ? "" : "Nhập ngày hợp lệ theo dd/mm/yyyy, trong khoảng cho phép.",
    );
    if (valid) {
      setLocal(parsed);
      onValueChange?.(parsed);
    }
  }
  return (
    <CalendarPicker
      type="date"
      label="Chọn ngày"
      value={parse(current)}
      min={String(min)}
      max={String(max)}
      required={required}
      commit={(next) => update(display(next))}
      trigger={(open, panelId, expanded) => (
        <>
          <input
            type="hidden"
            name={name}
            value={current}
            disabled={disabled}
          />
          <input
            {...props}
            id={id}
            ref={input}
            value={text}
            disabled={disabled}
            required={required}
            placeholder={props.placeholder || "dd/mm/yyyy"}
            inputMode="numeric"
            maxLength={10}
            onChange={(event) => update(event.target.value)}
          />
          {!props.readOnly && (
            <button
              type="button"
              className="calendar-field-icon"
              disabled={disabled}
              aria-label="Chọn ngày"
              aria-expanded={expanded}
              aria-controls={panelId}
              aria-haspopup="dialog"
              onClick={() => open()}
            >
              <CalendarDays size={16} />
            </button>
          )}
        </>
      )}
    />
  );
}
