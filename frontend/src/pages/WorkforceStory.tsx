import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

const chapters = [
  {
    title: "Xây nền cho đội ngũ",
    actor: "01 · THIẾT LẬP",
    text: "Một quán mới bắt đầu từ những con người phù hợp. Tập hợp hồ sơ, kỹ năng và quyền quản lý theo từng cơ sở.",
    result: "Đội ngũ có vị trí và trách nhiệm rõ ràng",
    kind: "onboarding",
  },
  {
    title: "Đăng ký thời gian rảnh",
    actor: "02 · CHUẨN BỊ",
    text: "Trước mỗi tuần, nhân viên đăng ký thời gian rảnh và nguyện vọng. Quản lý có căn cứ để cân đối nhu cầu của quán với thời gian của mỗi người.",
    result: "Sẵn sàng dữ liệu để phân công",
    kind: "availability",
  },
  {
    title: "Ghép đúng người vào ca",
    actor: "03 · PHÂN CÔNG",
    text: "Xếp lịch thủ công hoặc dùng tối ưu. Kiểm tra trùng ca, kỹ năng, giờ làm và thời gian nghỉ trước khi người quản lý công bố.",
    result: "Cả đội cùng theo dõi lịch đã công bố",
    kind: "schedule",
  },
  {
    title: "Giao việc và kiểm tra kết quả",
    actor: "04 · VẬN HÀNH",
    text: "Quản lý giao công việc và checklist theo ca cho từng nhân viên. Nhân viên cập nhật tiến độ, gửi kết quả; quản lý kiểm tra và xác nhận hoàn thành.",
    result: "Công việc được theo dõi đến bước kiểm tra",
    kind: "tasks",
  },
  {
    title: "Ghi nhận công minh bạch",
    actor: "05 · ĐỐI CHIẾU",
    text: "Đối chiếu thời gian làm thực tế, kiểm tra yêu cầu điều chỉnh và lý do. Người có quyền duyệt xác nhận trước khi công được đưa vào tính lương.",
    result: "Tách biệt giờ phân công và công đã duyệt",
    kind: "attendance",
  },
  {
    title: "Khép kỳ, mở kế hoạch mới",
    actor: "06 · CHỐT & CẢI THIỆN",
    text: "Lập lương cơ bản từ công đã duyệt và đơn giá có hiệu lực. Kiểm tra, chốt kỳ, ghi nhận khoản đã trả; xem lại phân công để chuẩn bị tuần tiếp theo.",
    result: "Có căn cứ cho kỳ lương và kế hoạch tiếp theo",
    kind: "payroll",
  },
];

/** AI-generated editorial photographs; illustrative scenes, never customer evidence. */
export function WorkforceArt({ kind, label }: { kind: string; label: string }) {
  const illustration =
    kind === "strategy"
      ? "/dashboard/cafe-schedule-empty.webp"
      : kind === "onboarding"
        ? "/dashboard/cafe-shift-summary.webp"
        : undefined;
  const eager = kind === "team";
  return (
    <img
      className={`wf-art wf-art-${kind}`}
      src={illustration ?? `/media/workforce/${kind}-photo-v1-1280.webp`}
      srcSet={illustration ? undefined : `/media/workforce/${kind}-photo-v1-640.webp 640w, /media/workforce/${kind}-photo-v1-1280.webp 1280w`}
      sizes="(max-width: 600px) 90vw, (max-width: 900px) 75vw, 740px"
      width={1280}
      height={853}
      alt={label}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      draggable={false}
    />
  );
}

export function WorkforceStory() {
  const rail = useRef<HTMLOListElement>(null);
  const drag = useRef<{ x: number; left: number } | null>(null);
  const [active, setActive] = useState(0);
  function go(index: number) {
    const target = Math.max(0, Math.min(chapters.length - 1, index));
    const node = rail.current;
    const card = node?.children[target] as HTMLElement | undefined;
    if (node && card)
      node.scrollTo({
        left: card.offsetLeft - node.offsetLeft,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }
  return (
    <div className="wf-story">
      <div className="wf-story-toolbar">
        <p>
          Kéo để khám phá từng bước{" "}
          <span>· {String(active + 1).padStart(2, "0")} / 06</span>
        </p>
        <div>
          <button
            type="button"
            aria-label="Bước trước"
            disabled={active === 0}
            onClick={() => go(active - 1)}
          >
            <ArrowLeft size={20} />
          </button>
          <button
            type="button"
            aria-label="Bước tiếp theo"
            disabled={active === 5}
            onClick={() => go(active + 1)}
          >
            <ArrowRight size={20} />
          </button>
        </div>
      </div>
      <ol
        ref={rail}
        className="wf-story-rail"
        tabIndex={0}
        aria-label="Hành trình quản lý nhân sự, dùng phím mũi tên để chuyển bước"
        onScroll={() => {
          const node = rail.current;
          if (!node) return;
          const cards = Array.from(node.children) as HTMLElement[];
          setActive(
            cards.reduce(
              (best, card, i) =>
                Math.abs(card.offsetLeft - node.offsetLeft - node.scrollLeft) <
                Math.abs(
                  cards[best].offsetLeft - node.offsetLeft - node.scrollLeft,
                )
                  ? i
                  : best,
              0,
            ),
          );
        }}
        onKeyDown={(e) => {
          if (
            e.key === "ArrowRight" ||
            e.key === "ArrowLeft" ||
            e.key === "Home" ||
            e.key === "End"
          ) {
            e.preventDefault();
            go(
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? 5
                  : active + (e.key === "ArrowRight" ? 1 : -1),
            );
          }
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || e.button !== 0) return;
          drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft };
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.classList.add("is-dragging");
        }}
        onPointerMove={(e) => {
          if (drag.current)
            e.currentTarget.scrollLeft =
              drag.current.left + drag.current.x - e.clientX;
        }}
        onPointerUp={(e) => {
          drag.current = null;
          e.currentTarget.classList.remove("is-dragging");
        }}
        onPointerCancel={(e) => {
          drag.current = null;
          e.currentTarget.classList.remove("is-dragging");
        }}
        onLostPointerCapture={(e) => {
          drag.current = null;
          e.currentTarget.classList.remove("is-dragging");
        }}
      >
        {chapters.map((chapter) => (
          <li key={chapter.kind}>
            <WorkforceArt
              kind={chapter.kind}
              label={`Minh họa ${chapter.title.toLowerCase()}`}
            />
            <div className="wf-chapter-copy">
              <p className="hrm-kicker">{chapter.actor}</p>
              <h3>{chapter.title}</h3>
              <p>{chapter.text}</p>
              <div className="wf-result">
                <Check size={18} aria-hidden="true" />
                <span>{chapter.result}</span>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <div className="wf-story-pagination" aria-label="Chọn bước quy trình">
        {chapters.map((chapter, i) => (
          <button
            type="button"
            key={chapter.kind}
            aria-label={`Bước ${i + 1}: ${chapter.title}`}
            aria-current={i === active ? "step" : undefined}
            onClick={() => go(i)}
          >
            <span />
          </button>
        ))}
      </div>
    </div>
  );
}
