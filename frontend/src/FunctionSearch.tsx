import { useEffect, useRef, useState } from "react";
import {
  Search,
  X,
  WalletCards,
  CalendarDays,
  Users,
  Settings,
  LayoutDashboard,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Modal } from "./components";
import "./function-search.css";

function category(path: string) {
  if (path.startsWith("/payroll")) return { name: "Lương", Icon: WalletCards };
  if (
    path.includes("schedule") ||
    path.includes("attendance") ||
    path.includes("shifts")
  )
    return { name: "Lịch làm việc & chấm công", Icon: CalendarDays };
  if (path.includes("employees")) return { name: "Nhân viên", Icon: Users };
  if (path.startsWith("/catalog")) return { name: "Danh mục", Icon: Settings };
  if (path.startsWith("/account")) return { name: "Tài khoản", Icon: Settings };
  return { name: "Quản lý", Icon: LayoutDashboard };
}
const normalize = (s: string) =>
  s
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
export function FunctionSearch({
  links,
  onClose,
  onChoose,
}: {
  links: { path: string; label: string }[];
  onClose: () => void;
  onChoose: (path: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const results = links.filter((link) =>
    normalize(`${link.label} ${category(link.path).name}`).includes(
      normalize(query.trim()),
    ),
  );
  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    list.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);
  return (
    <Modal open wide title="Tìm kiếm chức năng" onClose={onClose}>
      <div className="function-search">
        <div className="function-search-input">
          <Search size={23} />
          <input
            autoFocus
            ref={input}
            aria-label="Tìm chức năng"
            placeholder="Nhập tên chức năng cần mở, ví dụ: bảng chấm công"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                if (results.length)
                  setActive(
                    (i) =>
                      (i + (e.key === "ArrowDown" ? 1 : -1) + results.length) %
                      results.length,
                  );
              }
              if (e.key === "Enter" && results[active]) {
                e.preventDefault();
                onChoose(results[active].path);
              }
            }}
            aria-controls="function-search-results"
            aria-describedby="function-search-keyboard"
          />
          <button aria-label="Đóng tìm kiếm" onClick={onClose}>
            <X size={25} />
          </button>
        </div>
        <div
          className="header-search-results function-search-results"
          id="function-search-results"
          ref={list}
        >
          {results.map((link, index) => {
            const { name, Icon } = category(link.path);
            return (
              <button
                key={link.path}
                aria-label={link.label}
                data-index={index}
                className={active === index ? "is-selected" : ""}
                onFocus={() => setActive(index)}
                onMouseEnter={() => setActive(index)}
                onClick={() => onChoose(link.path)}
              >
                <span className="function-search-icon">
                  <Icon size={20} />
                </span>
                <span>
                  <strong>{link.label}</strong>
                  <small>{name}</small>
                </span>
              </button>
            );
          })}
          {!results.length && (
            <p className="function-search-empty" role="status">
              Không tìm thấy chức năng phù hợp.
            </p>
          )}
        </div>
        <footer id="function-search-keyboard">
          <span>
            <kbd>
              <ArrowUp size={13} />
            </kbd>
            <kbd>
              <ArrowDown size={13} />
            </kbd>{" "}
            di chuyển
          </span>
          <span>
            <kbd>Enter</kbd> để mở màn hình
          </span>
          <span>
            <kbd>Esc</kbd> đóng
          </span>
        </footer>
      </div>
    </Modal>
  );
}
