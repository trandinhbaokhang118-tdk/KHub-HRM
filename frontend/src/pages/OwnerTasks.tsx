import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { QrCode, Search, List, LayoutGrid, Headset, Home, X } from "lucide-react";
import { Modal } from "../components";
import { useWorkspace } from "../workspace";
import groups from "./owner-task-items.json";
import "./owner-tasks.css";

export function OwnerTasks() {
  const { me } = useWorkspace();
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [list, setList] = useState(false);
  const [dialog, setDialog] = useState<"help" | "history" | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const normalize = (text: string) =>
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .toLowerCase();
  const visible = groups
    .map((group) => ({
      ...group,
      items: (group.title==="Chấm công" && me.role==="owner"
        ? [...group.items,{label:"Điểm danh\nnhân viên", path:"/attendance-qr",image:0,x:0,y:0}]
        :group.items).filter((item) =>
        normalize(`${group.title} ${item.label}`).includes(
          normalize(query.trim()),
        ),
      ),
    }))
    .filter((group) => group.items.length);
  return (
    <div className={`owner-tasks ${list ? "ot-list" : ""}`}>
      <header className="ot-header">
        <h1>Tác vụ</h1>
        <div className="ot-tools">
          <button
            aria-label={searching ? "Đóng tìm tác vụ" : "Tìm tác vụ"}
            aria-expanded={searching}
            onClick={() => {
              setSearching(!searching);
              setQuery("");
              if (!searching)
                requestAnimationFrame(() => searchRef.current?.focus());
            }}
          >
            {searching ? <X /> : <Search />}
          </button>
          <button
            aria-label={list ? "Hiển thị dạng lưới" : "Hiển thị dạng danh sách"}
            aria-pressed={list}
            onClick={() => setList(!list)}
          >
            {list ? <LayoutGrid /> : <List />}
          </button>
          <div className="ot-shortcuts">
            <button
              aria-label="Hướng dẫn tác vụ"
              onClick={() => setDialog("help")}
            >
              <Headset />
            </button>
            <Link to="/app" aria-label="Về trang chủ">
              <Home />
            </Link>
          </div>
        </div>
        {searching && (
          <div className="ot-search">
            <Search size={19} />
            <input
              ref={searchRef}
              type="search"
              placeholder="Tìm tác vụ"
              aria-label="Tìm theo tên tác vụ"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setSearching(false);
                  setQuery("");
                }
              }}
            />
          </div>
        )}
      </header>
      <div className="ot-groups">
        {visible.map((group) => (
          <section
            className="ot-group"
            key={group.title}
            aria-label={group.title}
          >
            <h2>{group.title}</h2>
            <div className="ot-grid">
              {group.items.map((item) => {
                const contents = (
                  <>
                    {item.path==="/attendance-qr" ? <span className="ot-icon ot-qr" aria-hidden="true"><QrCode size={26}/></span> : <span
                      className="ot-icon"
                      aria-hidden="true"
                      style={{
                        backgroundImage: `url(/task-reference/${item.image}.png)`,
                        backgroundPosition: `-${item.x * 0.3}px -${item.y * 0.3}px`,
                      }}
                    />}
                    <span>{item.label}</span>
                  </>
                );
                return item.path === "history" ? (
                  <button
                    className="ot-item"
                    key={item.path}
                    onClick={() => setDialog("history")}
                  >
                    {contents}
                  </button>
                ) : (
                  <Link
                    className="ot-item"
                    key={item.path}
                    to={
                      item.path === "subscription"
                        ? `/branches/${me.branch.id}/subscription`
                        : item.path
                    }
                  >
                    {contents}
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
        {!visible.length && (
          <p className="ot-empty" role="status">
            Không tìm thấy tác vụ phù hợp.
          </p>
        )}
      </div>
      {dialog && (
        <Modal
          open
          title={dialog === "help" ? "Hướng dẫn tác vụ" : "Lịch sử thao tác"}
          onClose={() => setDialog(null)}
        >
          {dialog === "help" ? (
            <p>
              Chọn một tác vụ để mở chức năng quản lý. Dùng biểu tượng tìm kiếm
              để tìm theo tên, hoặc nút danh sách để thay đổi cách hiển thị. Dữ
              liệu được hiển thị theo cơ sở đang chọn.
            </p>
          ) : (
            <p>
              Lịch sử cập nhật được xem tại từng hồ sơ và chức năng tương ứng.
              Hiện chưa có trang lịch sử thao tác tổng hợp.
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
