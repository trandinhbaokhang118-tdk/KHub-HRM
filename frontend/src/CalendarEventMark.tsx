import { Flag } from "lucide-react";
import "./calendar-event.css";
export function CalendarEventMark({ name }: { name: string }) {
  return (
    <span className="calendar-event-mark" tabIndex={0} aria-label={name}>
      <Flag size={10} aria-hidden="true" />
      <span role="tooltip" className="calendar-event-tooltip">
        {name}
      </span>
    </span>
  );
}
