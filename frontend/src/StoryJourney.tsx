import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, ClipboardCheck, FileCheck2, Pause, Play, RotateCw } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { PublicMetrics } from "./types";
import { Link } from "react-router-dom";
import gsap from "gsap";
import "./story-journey.css";

const chapters = [
  { time: "06:30", label: "TRƯỚC GIỜ MỞ CỬA", title: "Ngày mới, bắt đầu cùng nhau.", text: "Tiếng cửa mở. Mùi cà phê đầu ngày. Có người đến sớm để mọi thứ sẵn sàng trước vị khách đầu tiên. Những chuẩn bị nhỏ ấy là khởi đầu của một trải nghiệm đáng nhớ.", icon: CalendarDays, items: ["Một lời chào đầu ngày", "Sự chuẩn bị chu đáo", "Một đội ngũ sẵn sàng"], accent: "mint" },
  { time: "12:00", label: "KHI QUÁN VÀO NHỊP", title: "Điều khách nhớ là cách ta quan tâm.", text: "Một món quen được nhớ. Một người đồng nghiệp được giúp đúng lúc. Giữa những giờ bận rộn, sự phối hợp và quan tâm tạo nên cá tính mà khách muốn quay lại.", icon: ClipboardCheck, items: ["Chăm chút từng cuộc gặp", "Đồng đội ở ngay bên", "Giữ cá tính của quán"], accent: "coral" },
  { time: "22:00", label: "SAU CA CUỐI CÙNG", title: "Đọng lại nhiều hơn một ngày làm việc.", text: "Sau vị khách cuối, cả đội thu dọn và nhìn lại một ngày. Một lời cảm ơn, một điều vừa học được, một ý tưởng cho ngày mai. Những điều ấy giữ con người gắn bó với nhau.", icon: FileCheck2, items: ["Ghi nhận sự cố gắng", "Lắng nghe điều cần đổi", "Hẹn một ngày tốt hơn"], accent: "lavender" },
] as const;

export function StoryJourney() {
  const rail = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [inView, setInView] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { setReduced(preference.matches); if (preference.matches) setPlaying(false); };
    const visibility = () => setHidden(document.hidden);
    update();
    preference.addEventListener("change", update);
    document.addEventListener("visibilitychange", visibility);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 });
    if (root.current) observer.observe(root.current);
    return () => { preference.removeEventListener("change", update); document.removeEventListener("visibilitychange", visibility); observer.disconnect(); };
  }, []);

  function go(index: number) {
    const element = rail.current;
    if (!element) return;
    const child = element.children[index] as HTMLElement;
    element.scrollTo({ left: child.offsetLeft - element.offsetLeft, behavior: reduced ? "instant" : "smooth" });
  }

  useEffect(() => {
    if (!playing || reduced || !inView || hidden) return;
    const timer = window.setInterval(() => {
      const element = rail.current;
      if (!element) return;
      const next = (active + 1) % chapters.length;
      const child = element.children[next] as HTMLElement;
      element.scrollTo({ left: child.offsetLeft - element.offsetLeft, behavior: "smooth" });
    }, 6500);
    return () => clearInterval(timer);
  }, [playing, reduced, inView, hidden, active]);

  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    // Let page scrolling resume at either boundary and preserve browser zoom.
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const max = element.scrollWidth - element.clientWidth;
      const delta = event.deltaY * (event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? element.clientWidth : 1);
      if ((delta < 0 && element.scrollLeft <= 1) || (delta > 0 && element.scrollLeft >= max - 1)) return;
      event.preventDefault();
      setPlaying(false);
      element.scrollLeft += delta;
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, []);

  useEffect(() => {
    if (reduced || !root.current) return;
    const context = gsap.context(() => {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        gsap.fromTo(".story-heading > *", { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.1, ease: "power2.out" });
        observer.disconnect();
      });
      observer.observe(root.current!);
      return () => observer.disconnect();
    }, root);
    return () => context.revert();
  }, [reduced]);

  return <section className="story-journey" ref={root} id="story-journey" aria-labelledby="story-title">
    <div className="story-heading public-container">
      <p className="public-eyebrow">MỘT NGÀY CỦA ĐỘI NGŨ</p>
      <h2 id="story-title">Từ ly đầu tiên.<br /><em>Đến ca cuối cùng.</em></h2>
      <p>Mỗi khoảnh khắc ở quán đều có con người phía sau. KHub kết nối những công việc ấy thành một hành trình rõ ràng.</p>
    </div>
    <div className="story-navigation public-container">
      <div className="story-tabs" role="group" aria-label="Chọn thời điểm">
        {chapters.map((chapter, index) => <button key={chapter.time} aria-pressed={active === index} onClick={() => { setPlaying(false); go(index); }}>{chapter.time}<span>{["Mở cửa", "Vào ca", "Chốt ngày"][index]}</span></button>)}
      </div>
      <div className="story-controls">
        <button title={playing ? "Tạm dừng hành trình" : "Phát hành trình"} aria-label={playing ? "Tạm dừng hành trình" : "Phát hành trình"} aria-pressed={playing} disabled={reduced} onClick={() => setPlaying(!playing)}>{playing ? <Pause size={19} /> : <Play size={19} />}</button>
        <button title="Chương trước" aria-label="Chương trước" disabled={active === 0} onClick={() => { setPlaying(false); go(active - 1); }}><ArrowLeft size={20} /></button>
        <button title="Chương tiếp theo" aria-label="Chương tiếp theo" disabled={active === 2} onClick={() => { setPlaying(false); go(active + 1); }}><ArrowRight size={20} /></button>
      </div>
    </div>
    <div className="story-rail" ref={rail} tabIndex={0} role="region" aria-label="Hành trình một ngày" onScroll={() => {
      const element = rail.current!;
      const distances = Array.from(element.children).map(child => Math.abs((child as HTMLElement).offsetLeft - element.offsetLeft - element.scrollLeft));
      setActive(distances.indexOf(Math.min(...distances)));
    }} onKeyDown={event => {
      if (event.target !== event.currentTarget) return;
      if (["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) { event.preventDefault(); setPlaying(false); go(event.key === "Home" ? 0 : event.key === "End" ? 2 : Math.max(0, Math.min(2, active + (event.key === "ArrowRight" ? 1 : -1)))); }
    }} onPointerDown={event => {
      if (event.pointerType !== "mouse" || event.button !== 0 || (event.target as HTMLElement).closest("a,button")) return;
      setPlaying(false); drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false };
      event.currentTarget.setPointerCapture(event.pointerId);
    }} onPointerMove={event => {
      if (!drag.current) return;
      const offset = event.clientX - drag.current.x;
      if (Math.abs(offset) > 5) drag.current.moved = true;
      if (drag.current.moved) { event.currentTarget.dataset.dragging = "true"; event.currentTarget.scrollLeft = drag.current.left - offset; }
    }} onPointerUp={event => { drag.current = null; delete event.currentTarget.dataset.dragging; }} onPointerCancel={event => { drag.current = null; delete event.currentTarget.dataset.dragging; }} onLostPointerCapture={event => { drag.current = null; delete event.currentTarget.dataset.dragging; }}>
      {chapters.map(({ time, label, title, text, icon: Icon, items, accent }, index) => <article className={`story-chapter story-${accent}`} key={time} aria-label={`${index + 1}. ${label}`}>
        <div className="story-chapter-copy"><span className="story-index">0{index + 1} / 03</span><p className="public-eyebrow">{label}</p><h3>{title}</h3><p>{text}</p><Link to="/about" className="public-text-link">Câu chuyện KHub <ArrowRight size={18} /></Link></div>
        <div className="story-chapter-art"><span className="story-time" aria-hidden="true">{time}</span><Icon className="story-main-icon" size={52} strokeWidth={1.2} aria-hidden="true" /><ul>{items.map((item, i) => <li key={item}><span>0{i + 1}</span>{item}</li>)}</ul><span className="story-art-caption">KHub / Nhịp vận hành mỗi ngày</span></div>
      </article>)}
    </div>
    <div className="story-progress public-container" aria-hidden="true"><span style={{ width: `${(active + 1) / 3 * 100}%` }} /></div>
  </section>;
}

export function BrandPulse() {
  const metrics = useQuery({
    queryKey: ["public-metrics"],
    queryFn: async ({ signal }): Promise<PublicMetrics> => {
      const response = await fetch("/api/v1/public/metrics", {
        credentials: "omit",
        signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
      });
      if (!response.ok) throw new Error("Số liệu đang tạm gián đoạn.");
      return response.json();
    },
    staleTime: 60000,
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
    retry: false,
  });
  const format = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
  const data = metrics.data;
  const updated = data ? new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit",
  }).format(new Date(data.updated_at)) : null;
  return <section className="brand-pulse" aria-labelledby="brand-pulse-title">
    <div className="public-container brand-pulse-inner">
      <div className="brand-pulse-copy">
        <p className="public-eyebrow">NHỮNG KẾT NỐI TRONG KHUB</p>
        <h2 id="brand-pulse-title">Mỗi con số.<br /><em>Đều có con người phía sau.</em></h2>
        <p>Những đội ngũ đang đồng hành, những ca làm nối tiếp.
          Một góc nhìn chung về nhịp làm việc trên KHub, mỗi ngày.</p>
        <Link className="public-text-link" to="/about">Tinh thần KHub <ArrowRight size={18} /></Link>
      </div>
      <div className="brand-totals" aria-busy={metrics.isFetching}>
        <dl className="public-metrics">
          <div className="public-metric-main"><dt>Nhân viên đang hoạt động</dt><dd>{data ? format.format(data.active_employees) : "—"}</dd></div>
          <div><dt>Ca làm hôm nay</dt><dd>{data ? format.format(data.shifts_today) : "—"}</dd><small>Ca đã công bố diễn ra trong ngày</small></div>
          <div><dt>Giờ phân công hôm nay</dt><dd>{data ? format.format(data.scheduled_minutes_today / 60) : "—"}</dd><small>Giờ theo lịch · chưa phải công thực</small></div>
        </dl>
        {metrics.isError && <div className="public-metrics-error" role="status"><span>{data ? "Chưa cập nhật được. Đang hiển thị lần gần nhất." : "Số liệu đang tạm gián đoạn."}</span><button title="Tải lại số liệu" aria-label="Tải lại số liệu" disabled={metrics.isFetching} onClick={() => void metrics.refetch()}><RotateCw size={17} /></button></div>}
        <p className="public-metrics-source">{updated ? `Cập nhật ${updated} · Giờ Việt Nam` : metrics.isPending ? "Đang tải số liệu…" : "Chưa có số liệu"}<br />Toàn hệ thống · Cơ sở đang hoạt động · Không gồm dữ liệu demo</p>
        <small className="public-metrics-cadence">Cập nhật mỗi 60 giây</small>
      </div>
    </div>
  </section>;
}
