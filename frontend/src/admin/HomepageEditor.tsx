import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { BrandLogo } from "../Brand";
import { ErrorBox, Loading } from "../components";
import { LandingProduct } from "../pages/LandingProduct";
import {
  DEFAULT_HOMEPAGE,
  normalizeHomepage,
  SECTION_LABELS,
  type Homepage,
  type SectionId,
} from "../pages/homepage-config";
import "../landing-product.css";
import "../public-experience.css";
import "./homepage-editor.css";

type Settings = {
  version: number;
  homepage: Homepage;
  backup: { retention_days: number; frequency: string; note: string };
  updated_at: string | null;
};
export function HomepageEditor() {
  const [published, setPublished] = useState("");
  const q = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: () => api<Settings>("/admin/settings"),
    refetchOnWindowFocus: false,
  });
  if (q.isLoading) return <Loading />;
  if (q.error)
    return <ErrorBox error={q.error} retry={() => void q.refetch()} />;
  return q.data ? (
    <>
      {published && (
        <p role="status" className="ac-notice">
          {published}
        </p>
      )}
      <Editor
        key={q.data.version}
        initial={q.data}
        onPublished={() => setPublished("Đã lưu và công bố trang chủ.")}
      />
    </>
  ) : null;
}
function Editor({
  initial,
  onPublished,
}: {
  initial: Settings;
  onPublished: () => void;
}) {
  const client = useQueryClient();
  const [home, setHome] = useState(() => normalizeHomepage(initial.homepage));
  const [past, setPast] = useState<Homepage[]>([]);
  const [selected, setSelected] = useState<SectionId | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState("");
  const [mobile, setMobile] = useState(false);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [expanded]);
  const changed =
    JSON.stringify(home) !==
    JSON.stringify(normalizeHomepage(initial.homepage));
  useEffect(() => {
    if (!changed) return;
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const leave = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (
        target.closest(".ac-sidebar nav button") &&
        !window.confirm("Bạn có thay đổi chưa công bố. Rời trình biên tập?")
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", leave, true);
    };
  }, [changed]);
  function replace(next: Homepage) {
    setPast((p) => [...p.slice(-19), home]);
    setHome(next);
    setNotice("");
  }
  function update<K extends keyof Homepage>(key: K, value: Homepage[K]) {
    replace({ ...home, [key]: value });
  }
  function move(from: SectionId, to: SectionId) {
    const order = [...home.section_order];
    order.splice(order.indexOf(from), 1);
    order.splice(home.section_order.indexOf(to), 0, from);
    update("section_order", order);
  }
  async function save() {
    setBusy(true);
    setError(null);
    try {
      const result = await api<Settings>("/admin/settings", "PUT", {
        version: initial.version,
        homepage: home,
        backup: initial.backup,
        reason,
      });
      client.setQueryData(["admin", "settings"], result);
      onPublished();
      await client.invalidateQueries({ queryKey: ["public", "site-settings"] });
      await client.invalidateQueries({
        queryKey: ["admin", "settings-history"],
      });
      setNotice("Đã lưu và công bố trang chủ.");
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={`hpe${expanded ? " hpe-expanded" : ""}`}>
      <div className="hpe-toolbar">
        <div>
          <button className="ac-button" onClick={() => setExpanded(!expanded)}>
            {expanded ? "Thu gọn trình biên tập" : "Mở rộng trình biên tập"}
          </button>
          <strong>Biên tập trang chủ trực quan</strong>
          <p>
            Rê chuột hoặc dùng Tab để hiện công cụ. Kéo tay nắm để đổi thứ tự.
          </p>
        </div>
        <div>
          <button
            className="ac-button"
            disabled={!past.length || busy}
            onClick={() => {
              setHome(past[past.length - 1]);
              setPast((p) => p.slice(0, -1));
            }}
          >
            Hoàn tác
          </button>
          <button
            className="ac-button"
            aria-pressed={mobile}
            onClick={() => setMobile(!mobile)}
          >
            {mobile ? "Xem desktop" : "Xem điện thoại"}
          </button>
          <a
            className="ac-button"
            href="/quan-ly-nhan-su-khub"
            target="_blank"
            rel="noreferrer"
          >
            Mở trang công khai ↗
          </a>
        </div>
      </div>
      {notice && <p role="status">{notice}</p>}
      {!!error && (
        <>
          <ErrorBox error={error} />
          <button
            className="ac-button"
            disabled={busy}
            onClick={async () => {
              if (
                !window.confirm(
                  "Bỏ bản đang sửa và tải cài đặt mới từ máy chủ?",
                )
              )
                return;
              setBusy(true);
              try {
                const latest = await api<Settings>("/admin/settings");
                client.setQueryData(["admin", "settings"], latest);
                setHome(normalizeHomepage(latest.homepage));
                setPast([]);
                setError(null);
              } catch (e) {
                setError(e);
              } finally {
                setBusy(false);
              }
            }}
          >
            Bỏ bản đang sửa và tải lại
          </button>
        </>
      )}
      <div className="hpe-layout">
        <div
          className={`hpe-preview ${mobile ? "is-phone" : ""}`}
          onClickCapture={(e) => {
            const target = e.target as HTMLElement;
            if (target.closest("a")) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
        >
          <header className="hpe-public-header">
            <BrandLogo />
            <nav>Tính năng · Quy trình · Hỏi đáp</nav>
            <span className="hpe-login-preview">Đăng nhập ↗</span>
          </header>
          <LandingProduct
            homepageOverride={home}
            editor={{ selected, onSelect: setSelected, onMove: move }}
          />
        </div>
        <aside className="hpe-inspector">
          <h2>
            {selected ? SECTION_LABELS[selected] : "Chọn vùng để chỉnh sửa"}
          </h2>
          <p>
            Cấu hình toàn trang áp dụng ngay trong bản xem trước; bấm Lưu để
            công bố.
          </p>
          <label>
            Vùng đang chọn
            <select
              aria-label="Chọn vùng chỉnh sửa"
              value={selected || ""}
              onChange={(e) =>
                setSelected((e.target.value as SectionId) || null)
              }
            >
              <option value="">Chọn vùng</option>
              {home.section_order.map((id) => (
                <option key={id} value={id}>
                  {SECTION_LABELS[id]}
                </option>
              ))}
            </select>
          </label>
          {selected && selected !== "hero" && (
            <label>
              Tiêu đề vùng
              <input
                value={home.section_titles?.[selected] || ""}
                maxLength={160}
                placeholder="Để trống để dùng nội dung mặc định"
                onChange={(e) => {
                  const next = { ...home.section_titles };
                  if (e.target.value) next[selected] = e.target.value;
                  else delete next[selected];
                  update("section_titles", next);
                }}
              />
            </label>
          )}
          {selected && selected !== "hero" && (
            <label className="hpe-check">
              <input
                type="checkbox"
                checked={home.hidden_sections.includes(selected)}
                onChange={(e) =>
                  update(
                    "hidden_sections",
                    e.target.checked
                      ? [...home.hidden_sections, selected]
                      : home.hidden_sections.filter((x) => x !== selected),
                  )
                }
              />
              Ẩn vùng này trên trang công khai
            </label>
          )}
          {selected === "hero" && (
            <>
              <label>
                Tiêu đề banner
                <input
                  maxLength={160}
                  value={home.title}
                  onChange={(e) => update("title", e.target.value)}
                />
              </label>
              <label>
                Mô tả banner
                <textarea
                  maxLength={400}
                  value={home.subtitle}
                  onChange={(e) => update("subtitle", e.target.value)}
                />
              </label>
              <label>
                Tiêu đề khối minh họa
                <input
                  maxLength={120}
                  value={home.banner_title}
                  onChange={(e) => update("banner_title", e.target.value)}
                />
              </label>
              <label>
                Nhãn khối minh họa
                <input
                  maxLength={100}
                  value={home.banner_caption}
                  onChange={(e) => update("banner_caption", e.target.value)}
                />
              </label>
            </>
          )}
          <fieldset>
            <legend>Màu sắc</legend>
            <label>
              Màu nhấn
              <select
                value={home.accent}
                onChange={(e) =>
                  update("accent", e.target.value as Homepage["accent"])
                }
              >
                <option value="coral">Cam KHub</option>
                <option value="blue">Xanh dương</option>
                <option value="teal">Xanh ngọc</option>
                <option value="violet">Tím</option>
              </select>
            </label>
            {(
              [
                ["background_color", "Màu nền trang"],
                ["banner_color", "Màu banner minh họa"],
                ["text_color", "Màu chữ nội dung"],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  type="color"
                  value={home[key]}
                  onChange={(e) => update(key, e.target.value)}
                />
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Font & kích thước</legend>
            <label>
              Kiểu chữ
              <select
                aria-label="Kiểu chữ"
                value={home.font}
                onChange={(e) =>
                  update("font", e.target.value as Homepage["font"])
                }
              >
                <option value="system">Font giao diện KHub</option>
                <option value="sans">Sans serif</option>
                <option value="serif">Serif</option>
              </select>
            </label>
            <label>
              Cỡ tiêu đề: {home.heading_size}px
              <input
                aria-label="Cỡ tiêu đề"
                type="range"
                min={32}
                max={76}
                value={home.heading_size}
                onChange={(e) => update("heading_size", Number(e.target.value))}
              />
            </label>
            <label>
              Cỡ nội dung: {home.body_size}px
              <input
                aria-label="Cỡ nội dung"
                type="range"
                min={14}
                max={22}
                value={home.body_size}
                onChange={(e) => update("body_size", Number(e.target.value))}
              />
            </label>
          </fieldset>
          <button
            className="ac-button"
            disabled={busy}
            onClick={() =>
              replace({
                ...DEFAULT_HOMEPAGE,
                section_order: [...DEFAULT_HOMEPAGE.section_order],
                hidden_sections: [],
              })
            }
          >
            Dùng bố cục mặc định
          </button>
          <label>
            Lý do công bố
            <textarea
              minLength={10}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <button
            className="ac-button hpe-save"
            disabled={
              busy ||
              !changed ||
              reason.trim().length < 10 ||
              home.title.trim().length < 5 ||
              home.subtitle.trim().length < 10
            }
            onClick={() => void save()}
          >
            {busy ? "Đang lưu…" : "Lưu & công bố"}
          </button>
          <p>
            Phiên bản {initial.version}. Nội dung chỉ lưu khi bạn công bố. Đổi
            vùng không làm mất bản đang sửa.
          </p>
        </aside>
      </div>
    </section>
  );
}
