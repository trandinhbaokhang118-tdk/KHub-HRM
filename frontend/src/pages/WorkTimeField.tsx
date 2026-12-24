import { useId, useState } from "react";
import { CalendarField } from "../CalendarField";
import { clock24, workSpan } from "./shift-time";
import "./work-time-field.css";

export function WorkTimeField({
  label,
  value,
  onChange,
  date,
  name,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  date?: { day: string; change: (day: string) => void };
  name?: string;
}) {
  const id = useId();
  const [time, period] = value.split(" ");
  return (
    <div className="field work-clock">
      <label htmlFor={id}>{label}</label>
      <div className="work-clock-row">
        {date && (
          <CalendarField
            type="date"
            required
            aria-label={`Ngày · ${label}`}
            value={date.day}
            onChange={(e) => date.change(e.target.value)}
          />
        )}
        <div className="work-clock-input">
          <input
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            required
            placeholder="hh:mm"
            pattern="(0?[1-9]|1[0-2]):[0-5][0-9]"
            title="Giờ từ 01 đến 12, phút từ 00 đến 59. Ví dụ 05:31"
            value={time}
            onChange={(e) => {
              let next = e.target.value;
              if (/^[2-9]\d{2}$/.test(next))
                next = "0" + next[0] + ":" + next.slice(1);
              else if (/^\d{3,4}$/.test(next))
                next = next.slice(0, 2) + ":" + next.slice(2);
              if (/^\d{0,2}(:\d{0,2})?$/.test(next))
                onChange(next + " " + period);
            }}
          />
          <select
            aria-label={`AM/PM · ${label}`}
            value={period}
            onChange={(e) => onChange(time + " " + e.target.value)}
          >
            <option>AM</option>
            <option>PM</option>
          </select>
        </div>
        {date && (
          <input
            type="hidden"
            name={name}
            value={date.day + "T" + clock24(value)}
          />
        )}
      </div>
    </div>
  );
}

export function CorrectionTimes() {
  const [day, setDay] = useState("");
  const [endDay, setEndDay] = useState("");
  const [start, setStart] = useState(" AM");
  const [end, setEnd] = useState(" AM");
  const [rest, setRest] = useState(false);
  const [breakDay, setBreakDay] = useState("");
  const [resumeDay, setResumeDay] = useState("");
  const [pause, setPause] = useState(" AM");
  const [resume, setResume] = useState(" AM");
  const span =
    day &&
    endDay &&
    clock24(start) &&
    clock24(end) &&
    workSpan(day + "T" + clock24(start), endDay + "T" + clock24(end));
  return (
    <>
      <WorkTimeField
        label="Bắt đầu làm thực tế"
        name="start_at"
        value={start}
        onChange={setStart}
        date={{
          day,
          change: (next) => {
            setDay(next);
            if (!endDay || endDay === day) setEndDay(next);
            if (!breakDay || breakDay === day) setBreakDay(next);
            if (!resumeDay || resumeDay === day) setResumeDay(next);
          },
        }}
      />
      <WorkTimeField
        label="Kết thúc làm thực tế"
        name="end_at"
        value={end}
        onChange={setEnd}
        date={{ day: endDay, change: setEndDay }}
      />
      <p className="muted">
        Giờ Việt Nam. Nếu làm qua đêm, chọn ngày kết thúc là ngày hôm sau. Chỉ
        gửi sau khi kết thúc công.
      </p>
      {span && <output className="work-span">{span}</output>}
      <label className="work-rest">
        <input
          type="checkbox"
          checked={rest}
          onChange={(e) => setRest(e.target.checked)}
        />
        Có nghỉ không hưởng lương
      </label>
      {rest && (
        <>
          <WorkTimeField
            label="Bắt đầu nghỉ không hưởng lương"
            name="break_start"
            value={pause}
            onChange={setPause}
            date={{ day: breakDay, change: setBreakDay }}
          />
          <WorkTimeField
            label="Kết thúc nghỉ không hưởng lương"
            name="break_end"
            value={resume}
            onChange={setResume}
            date={{ day: resumeDay, change: setResumeDay }}
          />
        </>
      )}
    </>
  );
}
