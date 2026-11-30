import type { ReactNode } from "react";
import "./skeleton.css";

export type SkeletonVariant =
  | "list"
  | "table"
  | "cards"
  | "calendar"
  | "dashboard"
  | "profile"
  | "report"
  | "qr";
const items = (count: number) => Array.from({ length: count }, (_, i) => i);
function Line({ short = false }: { short?: boolean }) {
  return <span className={`skeleton-line${short ? " short" : ""}`} />;
}
function Rows({ table = false }: { table?: boolean }) {
  return (
    <div className={table ? "skeleton-table" : "skeleton-list"}>
      {table && (
        <div className="skeleton-table-head">
          {items(4).map((i) => (
            <Line short key={i} />
          ))}
        </div>
      )}
      {items(4).map((i) => (
        <div
          className={table ? "skeleton-table-row" : "skeleton-list-row"}
          key={i}
        >
          <div className="skeleton-person">
            <span className="skeleton-avatar" />
            <div>
              <Line />
              <Line short />
            </div>
          </div>
          {table ? (
            <>
              <Line short />
              <Line short />
              <span className="skeleton-pill" />
            </>
          ) : (
            <span className="skeleton-pill" />
          )}
        </div>
      ))}
    </div>
  );
}
function Cards({ metrics = false }: { metrics?: boolean }) {
  return (
    <div className={`skeleton-cards${metrics ? " metrics" : ""}`}>
      {items(metrics ? 4 : 3).map((i) => (
        <div className="skeleton-card" key={i}>
          <Line short />
          <span className={metrics ? "skeleton-number" : "skeleton-avatar"} />
          <Line />
          <Line short />
        </div>
      ))}
    </div>
  );
}
function Calendar() {
  return (
    <div className="skeleton-calendar">
      {items(7).map((i) => (
        <div className="skeleton-day" key={i}>
          <Line short />
          {items(3).map((j) => (
            <div className="skeleton-shift" key={j}>
              <Line />
              <Line short />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
export function ContentSkeleton({
  variant = "list",
  label = "Đang tải dữ liệu…",
}: {
  variant?: SkeletonVariant;
  label?: string;
}) {
  let content: ReactNode;
  switch (variant) {
    case "table":
      content = <Rows table />;
      break;
    case "cards":
      content = <Cards />;
      break;
    case "calendar":
      content = (
        <>
          <div className="skeleton-heading">
            <Line short />
            <Line />
          </div>
          <Calendar />
        </>
      );
      break;
    case "dashboard":
      content = (
        <>
          <div className="skeleton-heading">
            <Line short />
            <Line />
          </div>
          <div className="skeleton-hero">
            <Line />
            <Line short />
          </div>
          <Cards metrics />
          <div className="skeleton-columns">
            <Rows />
            <Rows />
          </div>
        </>
      );
      break;
    case "profile":
      content = (
        <>
          <div className="skeleton-heading">
            <Line short />
            <Line />
          </div>
          <div className="skeleton-profile">
            <span className="skeleton-avatar large" />
            <div>
              <Line />
              <Line short />
            </div>
          </div>
          <div className="skeleton-fields">
            {items(6).map((i) => (
              <div key={i}>
                <Line short />
                <span className="skeleton-field" />
              </div>
            ))}
          </div>
        </>
      );
      break;
    case "report":
      content = (
        <>
          <Cards metrics />
          <Rows table />
        </>
      );
      break;
    case "qr":
      content = (
        <div className="skeleton-qr">
          <span className="skeleton-qr-square" />
          <Line />
          <Line short />
        </div>
      );
      break;
    default:
      content = <Rows />;
  }
  return (
    <div
      className={`content-skeleton content-skeleton--${variant}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">{label}</span>
      <div className="skeleton-body" aria-hidden="true">
        {content}
      </div>
    </div>
  );
}
