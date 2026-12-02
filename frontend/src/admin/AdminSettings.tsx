import type { Homepage } from "../pages/homepage-config";
import { useState, type CSSProperties, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, DatabaseBackup, Save, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { ErrorBox, Loading } from "../components";
import "./admin-settings.css";

type Settings = {
  version: number;
  homepage: Homepage;
  backup: {
    retention_days: number;
    frequency: "daily" | "weekly";
    note: string;
  };
  updated_at: string | null;
};
type Mode = "settings" | "homepage" | "backup";
const colors = {
  blue: "#2563eb",
  teal: "#0f766e",
  violet: "#7c3aed",
  coral: "#b63d1c",
};

export function AdminSettings({ mode = "settings" }: { mode?: Mode }) {
  const query = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: () => api<Settings>("/admin/settings"),
  });
  if (query.isLoading) return <Loading label="Đang tải cài đặt nền tảng…" />;
  if (query.error)
    return <ErrorBox error={query.error} retry={() => void query.refetch()} />;
  if (!query.data) return null;
  return <SettingsForm key={mode} initial={query.data} mode={mode} />;
}

function SettingsForm({ initial, mode }: { initial: Settings; mode: Mode }) {
  const client = useQueryClient();
  const [draft, setDraft] = useState(initial);
  const [baseline, setBaseline] = useState(initial);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);
  const changed = JSON.stringify(draft) !== JSON.stringify(baseline);
  const updateHome = (values: Partial<Settings["homepage"]>) => {
    setDraft({ ...draft, homepage: { ...draft.homepage, ...values } });
    setSaved(false);
  };
  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setSaved(false);
    try {
      const result = await api<Settings>("/admin/settings", "PUT", {
        version: draft.version,
        homepage: draft.homepage,
        backup: draft.backup,
        reason,
      });
      // Keep local feedback visible; the next entry uses the fresh cached version.
      setDraft(result);
      setBaseline(result);
      setSaved(true);
      setReason("");
      client.setQueryData(["admin", "settings"], result);
      await client.invalidateQueries({ queryKey: ["public", "site-settings"] });
      await client.invalidateQueries({
        queryKey: ["admin", "settings-history"],
      });
    } catch (err) {
      setError(err);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="acs-layout">
      <form className="ac-panel acs-form" onSubmit={submit}>
        <div className="ac-panel-title">
          <div>
            <h2>
              {mode === "backup"
                ? "Chính sách sao lưu"
                : mode === "homepage"
                  ? "Giao diện trang chủ công khai"
                  : "Cài đặt nền tảng"}
            </h2>
            <p>Phiên bản {draft.version} · thay đổi có lý do và lịch sử.</p>
          </div>
          <ShieldCheck size={20} />
        </div>
        {mode !== "backup" && (
          <fieldset>
            <legend>Nội dung trang chủ</legend>
            <label>
              Tiêu đề chính
              <input
                required
                minLength={5}
                maxLength={160}
                value={draft.homepage.title}
                onChange={(e) => updateHome({ title: e.target.value })}
              />
            </label>
            <label>
              Mô tả
              <textarea
                required
                minLength={10}
                maxLength={400}
                rows={4}
                value={draft.homepage.subtitle}
                onChange={(e) => updateHome({ subtitle: e.target.value })}
              />
            </label>
            <label>
              Màu nhấn
              <select
                value={draft.homepage.accent}
                onChange={(e) =>
                  updateHome({
                    accent: e.target.value as Settings["homepage"]["accent"],
                  })
                }
              >
                <option value="coral">Cam KHub</option>
                <option value="blue">Xanh dương</option>
                <option value="teal">Xanh ngọc</option>
                <option value="violet">Tím</option>
              </select>
            </label>
            <p className="acs-muted">
              Nội dung hiển thị ngay trên trang công khai sau khi lưu. Văn bản
              thuần, không nhận HTML hoặc mã giao diện.
            </p>
          </fieldset>
        )}
        {mode !== "homepage" && (
          <fieldset>
            <legend>Chính sách sao lưu dự kiến</legend>
            <div className="acs-pair">
              <label>
                Tần suất mục tiêu
                <select
                  value={draft.backup.frequency}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      backup: {
                        ...draft.backup,
                        frequency: e.target
                          .value as Settings["backup"]["frequency"],
                      },
                    })
                  }
                >
                  <option value="daily">Hằng ngày</option>
                  <option value="weekly">Hằng tuần</option>
                </select>
              </label>
              <label>
                Thời gian lưu (ngày)
                <input
                  type="number"
                  required
                  min={1}
                  max={365}
                  value={draft.backup.retention_days}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      backup: {
                        ...draft.backup,
                        retention_days: Number(e.target.value),
                      },
                    })
                  }
                />
              </label>
            </div>
            <label>
              Ghi chú vận hành
              <textarea
                maxLength={500}
                rows={3}
                value={draft.backup.note}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    backup: { ...draft.backup, note: e.target.value },
                  })
                }
              />
            </label>
            <p className="acs-muted">
              Lưu chính sách không khởi chạy hoặc đặt lịch backup. Tác vụ hạ
              tầng và diễn tập khôi phục cần được thiết lập, kiểm chứng riêng.
            </p>
          </fieldset>
        )}
        <label>
          Lý do thay đổi
          <textarea
            required
            minLength={10}
            maxLength={500}
            rows={2}
            placeholder="Nêu mục đích thay đổi (ít nhất 10 ký tự)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        {error ? (
          <div>
            <ErrorBox error={error} />
            <button
              type="button"
              className="ac-button"
              disabled={pending}
              onClick={async () => {
                setPending(true);
                try {
                  const current = await api<Settings>("/admin/settings");
                  setDraft(current);
                  setBaseline(current);
                  setReason("");
                  setError(null);
                  setSaved(false);
                  client.setQueryData(["admin", "settings"], current);
                } catch (err) {
                  setError(err);
                } finally {
                  setPending(false);
                }
              }}
            >
              Bỏ bản đang sửa và tải cài đặt mới
            </button>
          </div>
        ) : null}
        {saved && (
          <p role="status" className="acs-success">
            <Check size={17} />
            Đã lưu phiên bản {draft.version}.
          </p>
        )}
        <div className="acs-actions">
          <button
            type="button"
            className="ac-button"
            disabled={pending}
            onClick={() => {
              setDraft(baseline);
              setError(null);
              setSaved(false);
              setReason("");
            }}
          >
            Đặt lại bản đang sửa
          </button>
          <button
            className="ac-button acs-primary"
            type="submit"
            disabled={pending || !changed || reason.trim().length < 10}
          >
            <Save size={16} />
            {pending ? "Đang lưu…" : "Lưu cài đặt"}
          </button>
        </div>
      </form>
      <aside className="acs-aside">
        {mode !== "backup" && (
          <section
            className="ac-panel acs-preview"
            style={
              { "--acs-accent": colors[draft.homepage.accent] } as CSSProperties
            }
          >
            <small>XEM TRƯỚC · TRANG CHỦ</small>
            <h2>{draft.homepage.title}</h2>
            <p>{draft.homepage.subtitle}</p>
            <span>Đăng nhập KHub →</span>
            <a href="/" target="_blank" rel="noreferrer">
              Mở trang chủ đã công bố ↗
            </a>
          </section>
        )}
        <BackupRunbook compact={mode === "homepage"} />
      </aside>
    </div>
  );
}

export function BackupRunbook({ compact = false }: { compact?: boolean }) {
  return (
    <section className="ac-panel acs-runbook">
      <DatabaseBackup size={26} />
      <h2>Quy trình bảo vệ dữ liệu</h2>
      <p className="acs-muted">
        Chưa có bằng chứng backup/restore được xác minh từ trang này.
      </p>
      {!compact && (
        <ol>
          <li>
            <strong>Chuẩn bị</strong>
            <p>
              Chốt nơi lưu riêng, mã hóa, quyền truy cập và chính sách giữ bản
              sao.
            </p>
          </li>
          <li>
            <strong>Tạo bản sao</strong>
            <p>
              Dùng công cụ PostgreSQL tại môi trường vận hành; giữ khóa mã hóa
              tách khỏi bản sao.
            </p>
          </li>
          <li>
            <strong>Kiểm tra</strong>
            <p>
              Đọc danh mục archive, kiểm checksum và ghi thời điểm thực hiện
              thực tế.
            </p>
          </li>
          <li>
            <strong>Diễn tập khôi phục</strong>
            <p>
              Khôi phục vào database tách biệt, kiểm schema, dữ liệu và phân
              quyền trước khi xác nhận.
            </p>
          </li>
        </ol>
      )}
      <p>Không khôi phục đè database đang vận hành.</p>
    </section>
  );
}

export function AdminSettingsHistory() {
  const query = useQuery({
    queryKey: ["admin", "settings-history"],
    queryFn: () =>
      api<{
        items: {
          version: number;
          changed_fields: string[];
          reason: string;
          created_at: string;
        }[];
      }>("/admin/settings/history"),
  });
  if (query.isLoading) return <Loading label="Đang tải lịch sử cài đặt…" />;
  if (query.error)
    return <ErrorBox error={query.error} retry={() => void query.refetch()} />;
  return (
    <section className="ac-panel">
      <div className="ac-panel-title">
        <div>
          <h2>Lịch sử cài đặt nền tảng</h2>
          <p>50 thay đổi gần nhất, thời gian Việt Nam.</p>
        </div>
      </div>
      <div className="ac-table-scroll">
        <table className="ac-table">
          <thead>
            <tr>
              <th>Phiên bản</th>
              <th>Nội dung</th>
              <th>Lý do</th>
              <th>Thời gian</th>
            </tr>
          </thead>
          <tbody>
            {query.data?.items.map((item) => (
              <tr key={item.version}>
                <td>{item.version}</td>
                <td>
                  {item.changed_fields
                    .map((field) =>
                      field === "homepage" ? "Trang chủ" : "Chính sách sao lưu",
                    )
                    .join(", ")}
                </td>
                <td>{item.reason}</td>
                <td>
                  {new Date(item.created_at).toLocaleString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!query.data?.items.length && (
          <p className="ac-empty">Chưa có thay đổi cài đặt.</p>
        )}
      </div>
    </section>
  );
}
