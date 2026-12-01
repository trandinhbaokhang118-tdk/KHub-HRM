import { date, clock } from "../time";
import "./notice-detail.css";

export function NoticeDetail({
  body,
  createdAt,
}: {
  body: string;
  createdAt: string;
}) {
  return (
    <article className="khub-notice-detail">
      <time dateTime={createdAt}>
        {date(createdAt, { day: "2-digit", month: "2-digit", year: "numeric" })}{" "}
        · {clock(createdAt)}
      </time>
      <p>{body}</p>
    </article>
  );
}
