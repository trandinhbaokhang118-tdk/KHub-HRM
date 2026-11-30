import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Mouse, X } from "lucide-react";
import { phases, stations, type Cargo, type Point } from "./workforce-model";
import "./workforce-village.css";

const crew = [
  {
    color: "#ef865e",
    cargo: "folder",
    duration: 28,
    route: [
      [410, 425],
      [360, 345],
      [265, 300],
      [360, 345],
      [410, 425],
    ],
  },
  {
    color: "#66968c",
    cargo: "box",
    duration: 33,
    route: [
      [200, 405],
      [310, 450],
      [495, 365],
      [650, 330],
      [495, 365],
      [310, 450],
      [200, 405],
    ],
  },
  {
    color: "#dcb45c",
    cargo: "folder",
    duration: 25,
    route: [
      [465, 450],
      [520, 390],
      [465, 295],
      [520, 390],
      [465, 450],
    ],
  },
  {
    color: "#9d90bd",
    cargo: "none",
    duration: 31,
    route: [
      [445, 430],
      [520, 385],
      [665, 315],
      [520, 385],
      [445, 430],
    ],
  },
  {
    color: "#6589b5",
    cargo: "box",
    duration: 27,
    route: [
      [210, 415],
      [305, 450],
      [345, 360],
      [275, 315],
      [345, 360],
      [305, 450],
      [210, 415],
    ],
  },
  {
    color: "#c87366",
    cargo: "none",
    duration: 35,
    route: [
      [480, 435],
      [525, 380],
      [470, 285],
      [340, 350],
      [480, 435],
    ],
  },
] as const;

/** Interactive illustration only. No employee data or operational state. */
export function WorkforceVillage() {
  const host = useRef<HTMLElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const walkers = useRef<(SVGGElement | null)[]>([]);
  const clock = useRef(0);
  const wheelChangedAt = useRef(0);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [phase, setPhase] = useState(0);
  const [exploring, setExploring] = useState(false);
  const [selected, setSelected] = useState<
    (typeof stations)[number]["id"] | null
  >(null);
  const current = phases[phase];
  const station = stations.find((item) => item.id === selected);
  const workflowOpen = selected === "workflow";
  const running = visible && !reduced;

  useEffect(() => {
    const node = map.current;
    if (!node || !exploring) return;
    let total = 0;
    let last = 0;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY))
        return;
      const direction = Math.sign(event.deltaY);
      // Release page scrolling at both ends of the story.
      if (
        !direction ||
        (phase === 0 && direction < 0) ||
        (phase === phases.length - 1 && direction > 0)
      )
        return;
      event.preventDefault();
      const now = performance.now();
      if (now - wheelChangedAt.current < 450) return;
      if (now - last > 250 || Math.sign(total) !== direction) total = 0;
      last = now;
      total +=
        event.deltaY *
        (event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? node.clientHeight
            : 1);
      if (Math.abs(total) < 65) return;
      wheelChangedAt.current = now;
      total = 0;
      setPhase((value) =>
        Math.max(0, Math.min(phases.length - 1, value + direction)),
      );
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [exploring, phase]);

  useEffect(() => {
    clock.current = 0;
    // A meaningful static stage remains visible when motion is paused/reduced.
    crew.forEach((_, index) => {
      const point = phases[phase].destination[index];
      walkers.current[index]?.setAttribute(
        "transform",
        `translate(${point[0]} ${point[1]})`,
      );
    });
  }, [phase]);

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let inView = true;
    const update = () => {
      setReduced(preference.matches);
      setVisible(inView && !document.hidden);
    };
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            update();
          });
    if (host.current) observer?.observe(host.current);
    preference.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer?.disconnect();
      preference.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let previous: number | undefined;
    const tick = (now: number) => {
      if (previous !== undefined)
        clock.current += Math.min(now - previous, 80) / 1000;
      previous = now;
      crew.forEach((person, index) => {
        const destination = phases[phase].destination[index];
        const start: Point =
          phase === 1
            ? [635, 345]
            : phase === 3
              ? [635, 450]
              : [400 + index * 12, 405];
        const route: readonly Point[] = [
          start,
          [350 + index * 35, 405],
          destination,
          [350 + index * 35, 405],
          start,
        ];
        const progress =
          ((clock.current / person.duration + index * 0.173) % 1) *
          (route.length - 1);
        const segment = Math.floor(progress);
        // Short stop at each destination, then walk to the next station.
        const fraction = Math.max(0, (progress - segment - 0.12) / 0.88);
        const a = route[segment],
          b = route[segment + 1];
        const x = a[0] + (b[0] - a[0]) * fraction;
        const y = a[1] + (b[1] - a[1]) * fraction;
        const node = walkers.current[index];
        if (node) {
          node.setAttribute(
            "transform",
            `translate(${x.toFixed(2)} ${y.toFixed(2)})`,
          );
          node.style.setProperty("--facing", b[0] >= a[0] ? "1" : "-1");
          node.dataset.walking = fraction > 0 ? "true" : "false";
        }
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, phase]);

  return (
    <figure
      className="workforce-village"
      ref={host}
      data-running={running}
      data-phase={phase}
      data-details={selected !== null}
    >
      <div
        className="village-map-frame"
        ref={map}
        data-exploring={exploring}
        tabIndex={0}
        role="group"
        aria-label="Mô hình ca làm tương tác"
        onKeyDown={(event) => {
          if (!exploring) return;
          if (event.key === "Escape") {
            setExploring(false);
            setSelected(null);
          }
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            setPhase((value) =>
              Math.max(
                0,
                Math.min(
                  phases.length - 1,
                  value + (event.key === "ArrowRight" ? 1 : -1),
                ),
              ),
            );
          }
        }}
      >
        <svg
          viewBox="0 0 900 610"
          className="workforce-village__map"
          aria-hidden="true"
          focusable="false"
        >
          <ellipse
            cx="450"
            cy="510"
            rx="320"
            ry="65"
            fill="#170e0b"
            opacity=".28"
          />
          <path d="M65 295 450 92 840 295 450 565Z" fill="#b99875" />
          <path d="M65 295v24l385 270v-24Z" fill="#b48863" />
          <path d="m450 565 390-270v24L450 589Z" fill="#8e684e" />
          <path d="M75 292 450 105 827 293 450 550Z" fill="#e7d8b8" />
          <path d="m116 313 326-165 330 165-326 191Z" fill="#c5cda2" />
          <path
            d="M426 420 335 370 250 315M426 420 485 350 450 295M426 420 540 400 655 322M540 400 635 455"
            fill="none"
            stroke="#b3aa91"
            strokeWidth="45"
            strokeLinejoin="round"
          />
          <path
            d="M426 420 335 370 250 315M426 420 485 350 450 295M426 420 540 400 655 322M540 400 635 455"
            fill="none"
            stroke="#f4e9d2"
            strokeWidth="34"
            strokeLinejoin="round"
          />
          <Tree x={115} y={293} />
          <Tree x={757} y={342} />
          <Tree x={560} y={492} />
          <g transform="translate(348 294)">
            <path d="M-24 0v-69h51V0" fill="#805b42" />
            <rect
              x="-20"
              y="-65"
              width="43"
              height="46"
              rx="3"
              fill="#f8efdc"
            />
            <text
              x="1"
              y="-52"
              textAnchor="middle"
              fontSize="8"
              fontWeight="800"
              fill="#78503e"
            >
              PHÂN CA
            </text>
            <path
              d="M-14-42h31M-14-33h31M-5-46v23M7-46v23"
              stroke="#b8926e"
              strokeWidth="2"
            />
            <rect x="-13" y="-40" width="7" height="5" fill="#699f91" />
            <rect x="8" y="-31" width="7" height="5" fill="#e68c67" />
          </g>
          <Shop
            x={252}
            y={193}
            color="#689d91"
            shade="#416e66"
            name="QUẦY NƯỚC"
            kind="drink"
          />
          <Shop
            x={458}
            y={172}
            color="#e1b562"
            shade="#b98540"
            name="ĐỒ ĂN"
            kind="food"
          />
          <Office x={668} y={253} kind="warehouse" />
          <g transform="translate(680 425)" className="village-cashier">
            <ellipse cy="20" rx="63" ry="23" fill="#7b6c4d" opacity=".16" />
            <path d="m-54-27 62-31 54 26-62 32Z" fill="#fff0d8" />
            <path d="m-54-27 54 27v40l-54-27Z" fill="#d38b69" />
            <path d="m0 0 62-32v40L0 40Z" fill="#a9654c" />
            <path d="m-59-87 66-34 61 29-67 35Z" fill="#e89972" />
            <path d="M-53-84v57M62-90v58" stroke="#d1af86" strokeWidth="5" />
            <path d="m-59-87 60 30v12l-60-29Z" fill="#b5684d" />
            <text
              transform="matrix(1 .48 0 1 -49 -73)"
              fontSize="9"
              fontWeight="800"
              fill="#fff4dd"
            >
              THANH TOÁN
            </text>
            <path d="m-17-45 27-13v25l-27 13Z" fill="#374e4a" />
            <path d="m-13-43 19-9v17l-19 9Z" fill="#9dcbb4" />
            <path
              d="M-4-24v9l12-6"
              fill="none"
              stroke="#445c53"
              strokeWidth="4"
            />
            <path d="m18-24 19-10v11L18-13Z" fill="#f9f5e7" />
            <path d="m21-25 11-6M21-21l11-6" stroke="#a58a72" strokeWidth="2" />
            <path d="m-37 5 28 14v11l-28-14Z" fill="#f0bd88" />
            <circle cx="-18" cy="21" r="2" fill="#926749" />
            <text x="0" y="62" textAnchor="middle" className="village-label">
              THU NGÂN · HÓA ĐƠN
            </text>
          </g>
          <Office x={426} y={350} kind="dispatch" />
          <g transform="translate(320 455)">
            <ellipse cy="5" rx="16" ry="6" fill="#786345" opacity=".2" />
            <circle cy="-40" r="10" fill="#efc29e" />
            <path d="M-10-32h20l2 22h-24Z" fill="#5d9b91" />
            <path d="M-6-10v12M6-10v12" stroke="#3c4247" strokeWidth="6" />
            <CarriedItem kind="checklist" index={0} />
          </g>
          <g transform="translate(315 252)">
            <Planter />
          </g>
          <g transform="translate(594 315)">
            <Planter />
          </g>
          {crew.map((person, index) => (
            <g
              key={index}
              ref={(node) => {
                walkers.current[index] = node;
              }}
              transform={`translate(${person.route[0][0]} ${person.route[0][1]})`}
              className="village-worker"
              data-walking="true"
              style={{ animationDelay: `${index * -0.17}s` }}
            >
              <ellipse rx="13" ry="5" fill="#685546" opacity=".23" />
              <g className="village-worker__direction">
                <g className="village-worker__body">
                  <path
                    className="village-worker__leg village-worker__leg--left"
                    d="M-5-13v12"
                    stroke="#3c4247"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    className="village-worker__leg village-worker__leg--right"
                    d="M5-13v12"
                    stroke="#3c4247"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path d="M-9-32q9-5 18 0l2 21h-22Z" fill={person.color} />
                  <path d="M-5-28h10v16h-10Z" fill="#fff1d4" opacity=".7" />
                  <path
                    d="M-11-28-15-16M11-28 15-17"
                    stroke="#e5b48e"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  <rect
                    x="-3"
                    y="-29"
                    width="6"
                    height="5"
                    rx="1"
                    fill="#fff9eb"
                  />
                  <circle cy="-43" r="10" fill="#efc29e" />
                  <path
                    d="M-10-44q-2-15 12-12 10 1 9 12l-5-5-13 2Z"
                    fill={index % 2 ? "#59412f" : "#3b3430"}
                  />
                  <circle cx="5" cy="-43" r="1.2" fill="#4a3329" />
                  <CarriedItem kind={current.cargo[index]} index={index} />
                </g>
              </g>
            </g>
          ))}
          <Tree x={325} y={522} />
        </svg>
        {stations.map((item) => (
          <button
            key={item.id}
            type="button"
            className="village-hotspot"
            style={{ left: `${item.x / 9}%`, top: `${item.y / 6.1}%` }}
            aria-label={`Khám phá ${item.name.toLowerCase()}`}
            aria-pressed={selected === item.id}
            aria-expanded={selected === item.id}
            aria-controls="village-information"
            onClick={() => {
              setSelected(selected === item.id ? null : item.id);
              setExploring(false);
            }}
          >
            <span
              className={`village-hotspot__dot ${item.id === "workflow" ? "village-hotspot__dot--workflow" : ""}`}
            />
            <span className="village-hotspot__label">{item.name}</span>
          </button>
        ))}
      </div>
      <figcaption className="workforce-village__caption">
        <span /> MÔ HÌNH MINH HỌA · MỘT CA LÀM F&B
      </figcaption>
      <div className="village-quick-controls">
        <span>Bấm dấu chấm để xem · Chấm xanh: quy trình nhân viên</span>
      </div>
      {selected && (
        <div className="village-story" id="village-information">
          <div className="village-information__header">
            <strong>{station?.name}</strong>
            <button
              type="button"
              className="village-close"
              onClick={() => {
                setSelected(null);
                setExploring(false);
              }}
              aria-label="Đóng thông tin mô hình"
            >
              <X size={14} />
            </button>
          </div>
          {!workflowOpen && (
            <p className="village-station-detail">{station?.detail}</p>
          )}
          {workflowOpen && (
            <>
              <div className="village-story__toolbar">
                <button
                  type="button"
                  className="village-explore"
                  aria-pressed={exploring}
                  onClick={() => {
                    setExploring(!exploring);
                    if (!exploring) map.current?.focus({ preventScroll: true });
                  }}
                >
                  <Mouse size={14} />
                  {exploring ? "Thoát khám phá" : "Khám phá mô hình"}
                </button>
              </div>
              <p className="village-instruction">
                {exploring
                  ? "Lăn chuột trên mô hình để chuyển bước · ← → · Esc để thoát"
                  : "Bấm một quầy để xem · Bật khám phá để dùng con lăn"}
              </p>
              <div className="village-phases" aria-label="Quy trình một ca làm">
                {phases.map((item, index) => (
                  <button
                    key={item.name}
                    type="button"
                    aria-current={phase === index ? "step" : undefined}
                    onClick={() => setPhase(index)}
                  >
                    <span>0{index + 1}</span>
                    {item.name}
                  </button>
                ))}
              </div>
              <div
                className="village-story__detail"
                aria-live="polite"
                aria-atomic="true"
              >
                <strong>{current.title}</strong>
                <p>{current.text}</p>
              </div>
              <div className="village-story__nav">
                <button
                  type="button"
                  disabled={phase === 0}
                  onClick={() => setPhase(phase - 1)}
                  aria-label="Bước trước"
                >
                  <ArrowLeft size={14} />
                  Trước
                </button>
                <span>
                  {phase + 1} / {phases.length} · {current.name}
                </span>
                <button
                  type="button"
                  disabled={phase === phases.length - 1}
                  onClick={() => setPhase(phase + 1)}
                  aria-label="Bước tiếp"
                >
                  Tiếp
                  <ArrowRight size={14} />
                </button>
              </div>
            </>
          )}
        </div>
      )}
      <p className="sr-only">
        Mô hình minh họa nhân viên di chuyển, mang hàng và hồ sơ giữa khu điều
        phối trung tâm, văn phòng kho và hồ sơ, quầy nước, đồ ăn và thanh toán.
      </p>
    </figure>
  );
}

function Office({
  x,
  y,
  kind,
}: {
  x: number;
  y: number;
  kind: "dispatch" | "warehouse";
}) {
  const dispatch = kind === "dispatch",
    wall = dispatch ? "#66998d" : "#b78b65";
  return (
    <g
      transform={`translate(${x} ${y})`}
      className={`village-office village-office--${kind}`}
    >
      <ellipse cy="42" rx="82" ry="26" fill="#746247" opacity=".18" />
      <path d="m-70-60 76 35v95l-76-36Z" fill="#f6ead4" />
      <path d="m6-25 65-34v95L6 70Z" fill="#d9bf99" />
      <path d="m-81-65 70-45 94 43-77 42Z" fill={wall} />
      <path
        d="m-81-65 87 40v11l-87-40ZM6-25l77-42v11L6-14Z"
        fill={dispatch ? "#416c63" : "#875f42"}
      />
      <g transform="matrix(1 .46 0 1 -60 -43)">
        <rect width="60" height="18" rx="2" fill={wall} />
        <text
          x="30"
          y="12"
          textAnchor="middle"
          fontSize="8"
          fontWeight="800"
          fill="#fff8e9"
        >
          {dispatch ? "ĐIỀU PHỐI" : "KHO & HỒ SƠ"}
        </text>
        <rect x="2" y="27" width="24" height="30" fill="#88ac9c" />
        <path d="M14 27v30M2 42h24" stroke="#faf0da" strokeWidth="2" />
        <rect x="36" y="27" width="21" height="57" fill={wall} />
        <rect x="40" y="31" width="13" height="23" fill="#9bbca8" />
        <circle cx="41" cy="62" r="1.5" fill="#fff4d6" />
      </g>
      <g transform="matrix(1 -.51 0 1 19 -14)">
        <rect width="39" height="31" fill="#8ca990" />
        <path d="M19 0v31M0 15h39" stroke="#f5e7cd" strokeWidth="2" />
      </g>
      {!dispatch && (
        <g transform="translate(63 65) scale(.65)">
          <Box />
          <g transform="translate(22 7)">
            <Box />
          </g>
        </g>
      )}
      <text x="0" y="96" textAnchor="middle" className="village-label">
        {dispatch ? "VĂN PHÒNG TRUNG TÂM" : "VĂN PHÒNG KHO"}
      </text>
    </g>
  );
}

function CarriedItem({ kind, index }: { kind: Cargo; index: number }) {
  if (kind === "box")
    return (
      <g transform="translate(13 -18) scale(.7)">
        <Box />
      </g>
    );
  if (kind === "tray")
    return (
      <g transform="translate(16 -20)">
        <path d="M-10 1h26l-3 4H-7Z" fill="#5d6d63" />
        {index === 0 ? (
          <>
            <path d="M-5-13h10L3 0h-6Z" fill="#badbc7" />
            <path d="M1-13l3-6" stroke="#fff3d6" strokeWidth="2" />
          </>
        ) : (
          <>
            <ellipse cx="3" cy="-2" rx="9" ry="3" fill="#fff4d8" />
            <path d="M-3-4q6-11 12 0Z" fill="#dd9666" />
          </>
        )}
      </g>
    );
  return (
    <g transform="translate(15 -22)">
      <rect
        x="-6"
        y="-11"
        width="18"
        height="24"
        rx="2"
        fill={
          kind === "folder"
            ? "#eec668"
            : kind === "checklist"
              ? "#699e92"
              : "#fff9e9"
        }
      />
      <path
        d="M-2-4h10M-2 1h10M-2 6h7"
        stroke={
          kind === "folder" || kind === "checklist" ? "#fff7e5" : "#94735d"
        }
        strokeWidth="2"
      />
      {kind === "checklist" && (
        <path d="m-3-7 2 2 4-4" stroke="#fff8df" fill="none" strokeWidth="2" />
      )}
      {kind === "roster" && (
        <path d="M1-6v16M6-6v16" stroke="#9cbea4" strokeWidth="1.5" />
      )}
      {kind === "receipt" && (
        <path
          d="m-6 13 3-3 3 3 3-3 3 3 3-3 3 3"
          fill="none"
          stroke="#fff9e9"
          strokeWidth="2"
        />
      )}
    </g>
  );
}

function Box() {
  return (
    <g>
      <path d="m-12-12 14-7 12 6-14 7Z" fill="#e9bd83" />
      <path d="m-12-12 12 6v17l-12-6Z" fill="#c68c54" />
      <path d="m0-6 14-7V4L0 11Z" fill="#d8a269" />
      <path d="m-5-15 12 6v5" fill="none" stroke="#fae5b8" strokeWidth="3" />
    </g>
  );
}
function Planter() {
  return (
    <g>
      <path d="m-20 0 25-13 20 10L0 10Z" fill="#faf0d3" />
      <path d="m-20 0 20 10v10l-20-10Z" fill="#b8946e" />
      <path d="m0 10 25-13v10L0 20Z" fill="#8b704f" />
      <ellipse cx="0" cy="-5" rx="18" ry="10" fill="#759c76" />
      <ellipse cx="8" cy="-11" rx="12" ry="9" fill="#9fba86" />
    </g>
  );
}
function Tree({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="5" rx="22" ry="9" fill="#6b684e" opacity=".17" />
      <path d="M0 0v-37" stroke="#9a7654" strokeWidth="7" />
      <ellipse cy="-42" rx="23" ry="28" fill="#63866c" />
      <ellipse cx="-5" cy="-47" rx="17" ry="22" fill="#93b183" />
      <ellipse cx="-8" cy="-54" rx="8" ry="10" fill="#abc494" />
    </g>
  );
}
function Shop({
  x,
  y,
  color,
  shade,
  name,
  kind,
}: {
  x: number;
  y: number;
  color: string;
  shade: string;
  name: string;
  kind: "drink" | "food" | "chicken";
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="90" rx="89" ry="28" fill="#756342" opacity=".18" />
      <path d="m-70-10 78 35v86l-78-36Z" fill="#f7eed7" />
      <path d="m8 25 64-33v86L8 111Z" fill="#dac4a2" />
      <path d="m-78-14 72-37 86 38-72 39Z" fill={color} />
      <path d="m-78-14 86 40v12l-86-40Z" fill={shade} />
      <path d="m8 26 72-39v12L8 38Z" fill={shade} />
      <g transform="matrix(1 .46 0 1 -63 19)">
        <rect width="61" height="20" rx="3" fill={color} />
        <text
          x="30"
          y="14"
          textAnchor="middle"
          fontSize="10"
          fontWeight="800"
          fill="#fffaf0"
        >
          {name}
        </text>
        <rect x="2" y="29" width="28" height="35" rx="2" fill="#4f6b64" />
        <path d="M16 30v33M3 46h26" stroke="#b1c1a6" strokeWidth="2" />
        <rect x="39" y="29" width="19" height="49" rx="2" fill={shade} />
        <rect x="42" y="33" width="13" height="24" rx="1" fill="#abc1ac" />
        <circle cx="43" cy="63" r="1.5" fill="#f7e9be" />
      </g>
      <g transform="matrix(1 -.51 0 1 23 38)">
        <rect width="39" height="29" rx="3" fill={shade} opacity=".5" />
        <path d="M19 0v29M0 14h39" stroke="#f5e4bd" strokeWidth="2" />
      </g>
      <g transform="translate(0 -22)">
        <circle r="19" fill="#fff7df" />
        {kind === "drink" ? (
          <g fill="none" stroke={shade} strokeWidth="3">
            <path d="m-8-6 2 18h12L8-6ZM0-7l4-10" />
            <path d="M-6 0H7" />
          </g>
        ) : kind === "food" ? (
          <g fill="none" stroke={shade} strokeWidth="3">
            <ellipse cy="5" rx="12" ry="4" />
            <path d="M-10 3a10 10 0 0 1 20 0M0-9v-4" />
          </g>
        ) : (
          <g>
            <path
              d="M-10 6 1-4"
              stroke={shade}
              strokeWidth="7"
              strokeLinecap="round"
            />
            <ellipse
              cx="6"
              cy="-7"
              rx="9"
              ry="7"
              transform="rotate(-35 6 -7)"
              fill={color}
            />
            <circle cx="-11" cy="9" r="3" fill={shade} />
          </g>
        )}
      </g>
    </g>
  );
}
