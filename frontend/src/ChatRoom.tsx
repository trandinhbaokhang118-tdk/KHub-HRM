import { useLayoutEffect, useState } from "react";
import {
  Ellipsis,
  Users,
  Camera,
  Settings,
  Palette,
  Check,
} from "lucide-react";
import { Field, Form, Modal } from "./components";
import { api } from "./api";
import type { Conversation } from "./conversations";
import "./chat-room.css";

import { groupAvatar } from "./useChatRoom";
export function GroupOptions({
  conversation,
  mode,
}: {
  conversation?: Conversation;
  mode?: "avatar" | "settings";
}) {
  return (
    <>
      {mode !== "avatar" && (
        <>
          <Field label="Quyền riêng tư">
            <select
              name="privacy"
              defaultValue={conversation?.privacy ?? "private"}
            >
              <option value="private">Riêng tư</option>
              <option value="public">Công khai trong chi nhánh</option>
            </select>
          </Field>
          <small>
            Nhóm riêng tư chỉ hiển thị với người tạo và thành viên đã thêm. Nhóm
            công khai cho phép người trong chi nhánh xem và gửi tin.
          </small>
        </>
      )}
      {mode !== "settings" && (
        <>
          <Field label="Ảnh đại diện nhóm (JPG, PNG, WebP tối đa 2 MB)">
            <input
              type="file"
              name="avatar"
              accept="image/jpeg,image/png,image/webp"
            />
          </Field>
          {conversation?.avatar_url && (
            <label>
              <input type="checkbox" name="remove_avatar" /> Gỡ ảnh hiện tại
            </label>
          )}
        </>
      )}
    </>
  );
}

const themes = [
  ["default", "Mặc định", "#ebeeff"],
  ["mint", "Bạc hà", "#daf3e9"],
  ["sand", "Cát ấm", "#faecd7"],
  ["rose", "Hoa đào", "#fce2e9"],
  ["sky", "Trời xanh", "#d9eeff"],
  ["gray", "Xám nhạt", "#edf0f4"],
];
const headings = {
  menu: "Tùy chọn trò chuyện",
  avatar: "Ảnh đại diện nhóm",
  background: "Giao diện và hình nền",
  members: "Thành viên nhóm",
  settings: "Cài đặt nhóm",
};
type Panel = keyof typeof headings;
export function RoomPreferences({
  conversation: c,
  userId,
  branch,
  onUpdate,
  container,
}: {
  conversation: Conversation;
  userId: string;
  branch: string;
  onUpdate: (c: Conversation) => void;
  container: React.RefObject<HTMLDivElement | null>;
}) {
  const [panel, open] = useState<Panel | null>(null);
  const key = ["khub-chat", userId, branch, c.id].join(":");
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(key) || "default";
    } catch {
      return "default";
    }
  });
  const [error, fail] = useState("");
  const canEdit = c.group && c.created_by === userId;
  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return;
    const color = themes.find(([id]) => id === theme)?.[2];
    const custom = /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(theme);
    if (theme !== "default" && color)
      root.style.setProperty("--room-bg", color);
    if (custom)
      root.style.setProperty(
        "--room-bg",
        'linear-gradient(#ffffff55,#ffffff55),url("' +
          theme +
          '") center / cover',
      );
    return () => {
      root.style.removeProperty("--room-bg");
    };
  }, [theme, container]);
  function save(value: string) {
    try {
      if (value === "default") localStorage.removeItem(key);
      else localStorage.setItem(key, value);
      setTheme(value);
      fail("");
      open(null);
    } catch {
      fail(
        "Không lưu được nền. Hãy kiểm tra dung lượng và quyền lưu trữ trình duyệt.",
      );
    }
  }
  return (
    <>
      <button
        type="button"
        aria-label="Tùy chọn trò chuyện"
        aria-haspopup="dialog"
        onClick={() => open("menu")}
      >
        <Ellipsis size={23} />
      </button>
      <Modal
        open={!!panel}
        title={headings[panel ?? "menu"]}
        className="room-dialog"
        onClose={() => {
          open(null);
          fail("");
        }}
      >
        {panel === "menu" && (
          <div className="room-options">
            <button onClick={() => open("background")}>
              <Palette /> Giao diện và hình nền
            </button>
            {canEdit && (
              <button onClick={() => open("avatar")}>
                <Camera /> Đổi ảnh đại diện nhóm
              </button>
            )}
            {c.group && (
              <button onClick={() => open("members")}>
                <Users /> Thành viên ({c.members.length})
              </button>
            )}
            {canEdit && (
              <button onClick={() => open("settings")}>
                <Settings /> Cài đặt nhóm
              </button>
            )}
          </div>
        )}
        {panel === "members" && (
          <ul className="room-members">
            {c.members.map((m) => (
              <li key={m.id}>
                {m.name}
                {m.id === c.created_by && <small>Người tạo nhóm</small>}
              </li>
            ))}
          </ul>
        )}
        {panel === "background" && (
          <>
            <p>
              Nền chỉ thay đổi cho bạn trong cuộc trò chuyện này trên thiết bị
              hiện tại.
            </p>
            <div className="room-swatches">
              {themes.map(([id, name, color]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={theme === id}
                  onClick={() => save(id)}
                >
                  <span style={{ backgroundColor: color }}>
                    {theme === id && <Check size={20} />}
                  </span>
                  {name}
                </button>
              ))}
            </div>
            <Form
              label="Dùng ảnh đã chọn"
              onSubmit={async (form) => {
                const image = await groupAvatar(form, 960);
                if (image) save(image);
              }}
            >
              <Field label="Chọn ảnh nền (JPG, PNG, WebP tối đa 2 MB)">
                <input
                  required
                  type="file"
                  name="avatar"
                  accept="image/jpeg,image/png,image/webp"
                />
              </Field>
            </Form>
            {error && <p role="alert">{error}</p>}
          </>
        )}
        {canEdit && (panel === "avatar" || panel === "settings") && (
          <Form
            label="Lưu thay đổi"
            onSubmit={async (form) => {
              const avatar = await groupAvatar(form);
              if (panel === "avatar" && !avatar && !form.has("remove_avatar"))
                throw new Error("Hãy chọn ảnh đại diện hoặc gỡ ảnh hiện tại.");
              const updated = await api<Conversation>(
                "/mobile/conversations/" + c.id,
                "PATCH",
                {
                  privacy: form.get("privacy") ?? c.privacy,
                  avatar_url:
                    avatar ?? (form.has("remove_avatar") ? null : undefined),
                },
                true,
                undefined,
                branch,
              );
              onUpdate(updated);
              open(null);
            }}
          >
            <GroupOptions conversation={c} mode={panel} />
          </Form>
        )}
      </Modal>
    </>
  );
}
