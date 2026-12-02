import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

const chapters = [
  {
    title: "Xây nền cho đội ngũ",
    actor: "01 · THIẾT LẬP",
    text: "Một quán mới bắt đầu từ những con người phù hợp. Tập hợp hồ sơ, kỹ năng và quyền quản lý theo từng cơ sở.",
    result: "Đội ngũ có vị trí và trách nhiệm rõ ràng",
    kind: "team",
  },
  {
    title: "Lắng nghe giờ rảnh",
    actor: "02 · CHUẨN BỊ",
    text: "Trước mỗi tuần, nhân viên gửi khoảng rảnh và nguyện vọng. Quản lý có căn cứ để cân đối nhu cầu của quán với thời gian của mỗi người.",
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
    title: "Cùng nhau vào nhịp",
    actor: "04 · VẬN HÀNH",
    text: "Từ mở quán đến cuối ca, mỗi checklist có người phụ trách. Nhân viên hoàn tất, quản lý kiểm tra; nghỉ và đổi ca đi qua luồng duyệt riêng.",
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

/** Original editorial illustrations; symbolic workflow, never live product data. */
export function WorkforceArt({ kind, label }: { kind: string; label: string }) {
  const team = kind === "team" || kind === "strategy";
  return (
    <svg
      className={`wf-art wf-art-${kind}`}
      viewBox="0 0 560 340"
      role="img"
      aria-label={label}
    >
      <rect
        width="560"
        height="340"
        rx="20"
        fill={team ? "#eee9df" : kind === "payroll" ? "#e8eddf" : "#e6eeeb"}
      />
      <circle cx="470" cy="57" r="92" fill="#fff" opacity=".4" />
      <path d="M0 285 Q160 245 300 286 T560 270V340H0Z" fill="#ccd9cd" />
      {team ? (
        <>
          <rect x="58" y="55" width="272" height="190" rx="10" fill="#fffdf7" />
          <path
            d="M80 96H300M80 118H230"
            stroke="#ced6cd"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M93 213L140 173L184 190L239 145L293 158"
            fill="none"
            stroke="#a3432b"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <circle cx="239" cy="145" r="9" fill="#a3432b" />
          <path
            d="M362 260V139M362 177L294 155"
            stroke="#254f45"
            strokeWidth="30"
            strokeLinecap="round"
          />
          <circle cx="362" cy="103" r="28" fill="#d5a47b" />
          <path
            d="M335 99Q333 57 371 72Q394 80 388 105L374 87Z"
            fill="#293d36"
          />
          <path
            d="M142 294V251Q142 222 171 222Q202 222 202 251V294"
            fill="#a3432b"
          />
          <circle cx="173" cy="197" r="23" fill="#d5a47b" />
          <path
            d="M217 294V259Q217 230 248 230Q278 230 278 259V294"
            fill="#65887c"
          />
          <circle cx="248" cy="206" r="22" fill="#bc835d" />
          <rect x="311" y="277" width="111" height="13" rx="6" fill="#ad9474" />
        </>
      ) : (
        <>
          <rect
            x="85"
            y="42"
            width="340"
            height="246"
            rx="14"
            fill="#fffdf8"
            stroke="#c8d4cb"
          />
          <rect x="85" y="42" width="340" height="43" rx="14" fill="#244e43" />
          <rect x="85" y="67" width="340" height="18" fill="#244e43" />
          <circle cx="109" cy="63" r="5" fill="#edc49c" />
          <path
            d="M128 63H229"
            stroke="#d4e1d8"
            strokeWidth="6"
            strokeLinecap="round"
          />
          {kind === "availability" || kind === "schedule" ? (
            <>
              {[0, 1, 2, 3, 4].map((n) => (
                <g key={n}>
                  <path d={`M${145 + n * 53} 104V261`} stroke="#e3e7df" />
                  <rect
                    x={108 + n * 58}
                    y="101"
                    width="33"
                    height="9"
                    rx="4"
                    fill="#bdcfc4"
                  />
                </g>
              ))}
              {[0, 1, 2].map((n) => (
                <path key={n} d={`M103 ${137 + n * 45}H406`} stroke="#e3e7df" />
              ))}
              <rect
                x="109"
                y="147"
                width="87"
                height="29"
                rx="6"
                fill="#c8d9c8"
              />
              <rect
                x="224"
                y="192"
                width="112"
                height="29"
                rx="6"
                fill="#d69f78"
              />
              <rect
                x="283"
                y="147"
                width="112"
                height="29"
                rx="6"
                fill="#6e9484"
              />
              <rect
                x="166"
                y="237"
                width="111"
                height="29"
                rx="6"
                fill="#e5c7a4"
              />
              {kind === "availability" && (
                <circle cx="361" cy="228" r="28" fill="#244e43" />
              )}
            </>
          ) : kind === "tasks" ? (
            <>
              {[0, 1, 2, 3].map((n) => (
                <g key={n}>
                  <rect
                    x="112"
                    y={108 + n * 40}
                    width="22"
                    height="22"
                    rx="5"
                    fill={n < 3 ? "#d4e2d3" : "#eee9df"}
                  />
                  {n < 3 && (
                    <path
                      d={`M117 ${119 + n * 40}l5 5 8-10`}
                      stroke="#345e49"
                      strokeWidth="3"
                      fill="none"
                    />
                  )}
                  <path
                    d={`M151 ${119 + n * 40}H${n % 2 ? 310 : 367}`}
                    stroke="#c8d4cb"
                    strokeWidth="8"
                    strokeLinecap="round"
                  />
                </g>
              ))}
            </>
          ) : kind === "attendance" ? (
            <>
              <circle cx="196" cy="176" r="62" fill="#e4ede4" />
              <circle
                cx="196"
                cy="176"
                r="47"
                stroke="#769783"
                fill="none"
                strokeWidth="3"
              />
              <path
                d="M196 145V176L222 192"
                stroke="#244e43"
                strokeWidth="6"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M285 131H382M285 157H351M285 183H378"
                stroke="#c8d4cb"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <rect
                x="283"
                y="214"
                width="106"
                height="30"
                rx="15"
                fill="#d4e2d3"
              />
            </>
          ) : (
            <>
              <rect
                x="111"
                y="105"
                width="121"
                height="142"
                rx="7"
                fill="#eef0e5"
              />
              <path
                d="M130 130H210M130 152H191M130 222H211"
                stroke="#acbdab"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M271 244V195M308 244V165M345 244V133M382 244V113"
                stroke="#73927a"
                strokeWidth="24"
              />
              <path d="M263 268H400" stroke="#ced6c5" strokeWidth="3" />
            </>
          )}
          <circle cx="435" cy="252" r="43" fill="#b34e30" />
          <path
            d="M416 252L430 265L455 238"
            stroke="#fff5e8"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </>
      )}
      <path
        d="M40 291V251M29 266L40 277L52 254"
        stroke="#6f8d69"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <rect x="25" y="288" width="32" height="25" rx="5" fill="#b68e65" />
    </svg>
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
      <p className="wf-art-caption">
        Hình minh họa quy trình KHub · Không phải dữ liệu vận hành
      </p>
    </div>
  );
}
