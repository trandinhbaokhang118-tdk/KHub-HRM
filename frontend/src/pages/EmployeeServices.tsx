import {
  ChatComposer,
  ChatMessageExtra,
  type ChatPayload,
} from "../ChatActions";
import type { Conversation, MessageEntry } from "../conversations";
import { NoticeDetail } from "./NoticeDetail";
import { EmployeeBackButton } from "../EmployeeBackButton";
import { useState, useRef, useEffect } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  MoreVertical,
  MessageCircle,
  Plus,
  UserRoundPlus,
  MessageSquarePlus,
  Bell,
  Share2,
  CheckCircle2,
  CheckCheck,
  Clock3,
  Search,
  Headphones,
  Megaphone,
  Lightbulb,
  Bug,
  History,
  Home,
} from "lucide-react";
import { api } from "../api";
import { useWorkspace } from "../workspace";
import {
  Badge,
  Button,
  ErrorBox,
  Field,
  Form,
  Loading,
  Modal,
} from "../components";
import { clock, date } from "../time";
import { OperationalMessages } from "./OperationalMessages";
import { useOperations, type Operation } from "./useOperations";

type Message = {
  id: string;
  sender_id: string;
  sender_name: string;
  body: string;
  created_at: string;
  kind?: string;
  payload?: ChatPayload;
};
type ChatPeer = {
  id: string;
  name: string;
  employee_id: string | null;
  code: string | null;
  department_id: string | null;
  department_name: string | null;
};

function searchKey(value: string) {
  return value
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d")
    .trim();
}

async function groupAvatar(form: FormData) {
  const file = form.get("avatar");
  if (!(file instanceof File) || !file.size) return undefined;
  if (
    file.size > 2_000_000 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  ) {
    throw new Error("Chọn ảnh JPG, PNG hoặc WebP tối đa 2 MB.");
  }
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  }).catch(() => {
    throw new Error("Không đọc được ảnh đại diện.");
  });
  try {
    const scale = Math.min(1, 128 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Không xử lý được ảnh đại diện.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.84);
  } finally {
    bitmap.close();
  }
}

function GroupOptions({ conversation }: { conversation?: Conversation }) {
  return (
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
  );
}

export function EmployeeMessages() {
  const [entryParams, setEntryParams] = useSearchParams();
  const entry = useLocation().state?.messageEntry as MessageEntry | undefined;
  const initialFeedback = entryParams.get("feedback");
  const [openedNotice, setOpenedNotice] = useState<Operation | null>(null);
  const [operationsOpen, setOperationsOpen] = useState(false);
  const [subpage, setSubpage] = useState<"feedback" | "channel" | null>(
    initialFeedback === "idea" || initialFeedback === "bug"
      ? "feedback"
      : entry?.mode === "channel"
        ? "channel"
        : null,
  );
  const [feedbackKind, setFeedbackKind] = useState<"idea" | "bug">(
    initialFeedback === "bug" ? "bug" : "idea",
  );
  const [feedbackSent, setFeedbackSent] = useState(false);
  const feedbackKey = useRef<string | null>(null);
  const [search, setSearch] = useState(entry?.search ?? "");
  const [searchOpen, setSearchOpen] = useState(Boolean(entry?.search));
  const { me } = useWorkspace();
  const operations = useOperations();
  const unreadOperations =
    operations.data?.filter((item) => item.notification_id && !item.read)
      .length ?? 0;
  const queryClient = useQueryClient();
  const [markAllBusy, setMarkAllBusy] = useState(false);
  const [markAllError, setMarkAllError] = useState<unknown>(null);
  const markAllRead = async () => {
    if (markAllBusy) return;
    setMarkAllBusy(true);
    setMarkAllError(null);
    try {
      await api<{ updated: number }>("/notifications/read-all", "PATCH");
      await operations.refetch();
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
      await queryClient.invalidateQueries({ queryKey: ["message-unread"] });
    } catch (error) {
      setMarkAllError(error);
      await operations.refetch();
    } finally {
      setMarkAllBusy(false);
    }
  };

  const [selected, setSelected] = useState<Conversation | null>(() =>
      entry?.conversationId
        ? (queryClient
            .getQueryData<
              Conversation[]
            >(["mobile-conversations", me.branch.id, 1])
            ?.find((item) => item.id === entry.conversationId) ?? null)
        : null,
    ),
    [create, setCreate] = useState<"direct" | "group" | null>(
      entry?.mode === "direct" || entry?.mode === "group" ? entry.mode : null,
    ),
    [members, setMembers] = useState<string[]>([]),
    [peerSearch, setPeerSearch] = useState(""),
    [peerDepartment, setPeerDepartment] = useState(""),
    [peerBranch, setPeerBranch] = useState(""),
    [settingsOpen, setSettingsOpen] = useState(false),
    [listBranch, setListBranch] = useState(me.branch.id),
    [page, setPage] = useState(1),
    [messagePage, setMessagePage] = useState(1);

  const conversations = useQuery({
    queryKey: ["mobile-conversations", listBranch, page],
    queryFn: () =>
      api<Conversation[]>(
        `/mobile/conversations?page=${page}`,
        "GET",
        undefined,
        true,
        undefined,
        listBranch,
      ),
    refetchInterval: 10000,
  });
  const branchId = (create === "group" && peerBranch) || listBranch;
  const branches = useQuery({
    queryKey: ["message-branches", me.id, me.branch.id],
    queryFn: () =>
      api<{ id: string; name: string; active: boolean }[]>("/branches"),
    enabled: create === "group" || me.role === "owner",
  });
  const branchOptions =
    branches.data?.filter(
      (branch) =>
        me.role === "owner" && branch.active && branch.id !== me.branch.id,
    ) ?? [];
  const branchChoices = (
    <>
      <option value={me.branch.id}>{me.branch.name}</option>
      {branchOptions.map((branch) => (
        <option key={branch.id} value={branch.id}>
          {branch.name}
        </option>
      ))}
    </>
  );
  const peers = useQuery({
    queryKey: ["mobile-peers", me.id, branchId],
    queryFn: () =>
      api<ChatPeer[]>(
        "/mobile/peers",
        "GET",
        undefined,
        true,
        undefined,
        branchId,
      ),
    enabled: !!create,
  });
  const departments = new Map(
    (peers.data ?? []).flatMap((peer) =>
      peer.department_id && peer.department_name
        ? [[peer.department_id, peer.department_name] as const]
        : [],
    ),
  );
  const term = searchKey(peerSearch);
  const visiblePeers = (peers.data ?? []).filter(
    (peer) =>
      create !== "group" ||
      ((!peerDepartment || peer.department_id === peerDepartment) &&
        [peer.name, peer.code, peer.employee_id, peer.id].some(
          (value) => value && searchKey(value).includes(term),
        )),
  );
  const allVisibleSelected =
    visiblePeers.length > 0 &&
    visiblePeers.every((peer) => members.includes(peer.id));
  const selectAllWouldExceedLimit =
    new Set([...members, ...visiblePeers.map((peer) => peer.id)]).size > 49;
  const selectedBranch = selected?.branch_id ?? me.branch.id;
  const messages = useQuery({
    queryKey: ["mobile-messages", selectedBranch, selected?.id, messagePage],
    queryFn: () =>
      api<Message[]>(
        `/mobile/conversations/${selected!.id}/messages?page=${messagePage}`,
        "GET",
        undefined,
        true,
        undefined,
        selectedBranch,
      ),
    enabled: !!selected,
    refetchInterval: 5000,
  });
  useEffect(() => {
    if (
      !selected?.id ||
      operationsOpen ||
      subpage !== null ||
      !messages.data?.length ||
      document.visibilityState !== "visible"
    )
      return;
    let active = true;
    void api(
      `/mobile/conversations/${selected.id}/read`,
      "POST",
      { message_ids: messages.data.map((message) => message.id) },
      true,
      undefined,
      selectedBranch,
    )
      .then(() => {
        if (active)
          void queryClient.invalidateQueries({ queryKey: ["message-unread"] });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [
    selected?.id,
    selectedBranch,
    messages.data,
    messages.dataUpdatedAt,
    operationsOpen,
    subpage,
    queryClient,
  ]);

  return (
    <div
      className={`hrm-page hrm-messages ${selected ? "chat-is-open" : ""} ${subpage || operationsOpen ? "hrm-messages-detail" : "hrm-messages-index"}`}
    >
      <header
        className={`hrm-task-header hrm-messages-header${operationsOpen || subpage || selected ? " is-operations" : ""}`}
      >
        {(operationsOpen || subpage || selected) && (
          <EmployeeBackButton
            className="hrm-operations-back"
            onBack={() => {
              if (openedNotice) {
                setOpenedNotice(null);
              } else if (subpage) {
                setSubpage(null);
                if (entryParams.has("feedback")) {
                  const nextParams = new URLSearchParams(entryParams);
                  nextParams.delete("feedback");
                  setEntryParams(nextParams, { replace: true });
                }
              } else if (operationsOpen) setOperationsOpen(false);
              else setSelected(null);
            }}
          />
        )}
        {selected && (
          <span className="chat-avatar chat-header-avatar">
            {selected.avatar_url ? (
              <img src={selected.avatar_url} alt="" />
            ) : (
              selected.title.slice(0, 2).toUpperCase()
            )}
          </span>
        )}
        <h1 className={openedNotice ? "hrm-notice-heading" : undefined}>
          {openedNotice
            ? openedNotice.title
            : subpage === "feedback"
              ? "Góp ý, báo lỗi"
              : subpage === "channel"
                ? "Kênh thông báo"
                : operationsOpen
                  ? "Tin nhắn vận hành"
                  : selected
                    ? selected.title
                    : "Tin nhắn"}
        </h1>
        {!openedNotice && (
          <div>
            {selected ? (
              selected.group && selected.created_by === me.id ? (
                <button
                  type="button"
                  aria-label="Cài đặt nhóm"
                  onClick={() => setSettingsOpen(true)}
                >
                  <MoreVertical size={22} />
                </button>
              ) : null
            ) : subpage ? null : operationsOpen ? (
              <button
                type="button"
                aria-label="Đánh dấu tất cả đã đọc"
                title="Đánh dấu tất cả đã đọc"
                disabled={markAllBusy}
                onClick={() => void markAllRead()}
              >
                <CheckCheck size={21} />
              </button>
            ) : (
              <button
                type="button"
                aria-label="Tìm cuộc trò chuyện"
                onClick={() => setSearchOpen(!searchOpen)}
              >
                <Search size={21} />
              </button>
            )}
            {subpage === "feedback" ? (
              <Link to="/employee/requests" aria-label="Lịch sử yêu cầu">
                <History size={21} />
              </Link>
            ) : (
              <button
                type="button"
                aria-label="Góp ý, báo lỗi"
                onClick={() => setSubpage("feedback")}
              >
                <Headphones size={21} />
              </button>
            )}
            <Link
              to={
                me.role === "employee" && !me.can_manage_branch
                  ? "/employee"
                  : "/app"
              }
              aria-label="Về trang chủ"
            >
              <Home size={21} />
            </Link>
          </div>
        )}
      </header>
      {searchOpen && !operationsOpen && !subpage && (
        <input
          className="hrm-message-search"
          aria-label="Tìm tên cuộc trò chuyện"
          placeholder="Tìm cuộc trò chuyện…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}
      {subpage === "feedback" ? (
        <section className="hrm-message-detail-form">
          <div className="ma-feedback-tabs" aria-label="Loại góp ý">
            <button
              type="button"
              aria-pressed={feedbackKind === "idea"}
              onClick={() => {
                setFeedbackKind("idea");
                setFeedbackSent(false);
              }}
            >
              Đóng góp ý kiến
            </button>
            <button
              type="button"
              aria-pressed={feedbackKind === "bug"}
              onClick={() => {
                setFeedbackKind("bug");
                setFeedbackSent(false);
              }}
            >
              Báo lỗi
            </button>
          </div>
          <p className="hrm-message-info">
            {feedbackKind === "bug" ? (
              <Bug size={20} />
            ) : (
              <Lightbulb size={20} />
            )}
            {feedbackKind === "bug"
              ? "Mô tả lỗi và các bước để cơ sở có thể kiểm tra."
              : "Bạn có thể đề xuất tính năng giúp công việc thuận tiện hơn."}
          </p>
          {feedbackSent ? (
            <p role="status">Đã gửi về cơ sở.</p>
          ) : (
            <Form
              label="Gửi"
              onSubmit={async (form) => {
                feedbackKey.current ??= crypto.randomUUID();
                await api("/mobile/requests", "POST", {
                  kind: "feedback",
                  reason: `${feedbackKind === "bug" ? "[Báo lỗi]" : "[Góp ý]"} ${String(form.get("description")).trim()}`,
                  client_key: feedbackKey.current,
                });
                feedbackKey.current = null;
                setFeedbackSent(true);
              }}
            >
              <Field label="Mô tả *">
                <textarea
                  name="description"
                  required
                  minLength={10}
                  maxLength={900}
                  rows={4}
                />
              </Field>
            </Form>
          )}
        </section>
      ) : subpage === "channel" ? (
        <section className="hrm-message-detail-form">
          <p className="hrm-message-info">
            <Megaphone size={20} />
            Cơ sở phát hành bản tin để nhân viên theo dõi.
          </p>
          <Link className="button" to="/internal/bulletins">
            Mở bản tin cơ sở
          </Link>
        </section>
      ) : operationsOpen ? (
        <>
          <div hidden={openedNotice !== null}>
            <OperationalMessages
              actionError={markAllError}
              onOpen={setOpenedNotice}
            />
          </div>
          {openedNotice && (
            <NoticeDetail
              body={openedNotice.body}
              createdAt={openedNotice.created_at}
            />
          )}
        </>
      ) : !selected ? (
        <>
          <button
            type="button"
            className="hrm-operation-entry"
            onClick={() => setOperationsOpen(true)}
          >
            <span className="hrm-operation-bell">
              <Bell size={24} fill="currentColor" aria-hidden="true" />
              {unreadOperations > 0 && (
                <span
                  className="hrm-operation-count"
                  aria-label={`${unreadOperations} thông báo chưa đọc`}
                >
                  {unreadOperations}
                </span>
              )}
            </span>
            <span>
              <strong>Tin nhắn vận hành</strong>
              <small>
                {operations.data?.[0]?.title || "Chưa có tin nhắn vận hành"}
              </small>
            </span>
          </button>
          <section className="hrm-card hrm-message-list">
            <div className="hrm-section-title hrm-message-actions">
              <Button
                onClick={() => {
                  setCreate("direct");
                  setMembers([]);
                }}
              >
                <MessageSquarePlus size={20} aria-hidden="true" />
                Tin nhắn mới
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setCreate("group");
                  setMembers([]);
                  setPeerSearch("");
                  setPeerDepartment("");
                  setPeerBranch("");
                }}
              >
                <UserRoundPlus size={20} aria-hidden="true" />
                Tạo nhóm mới
              </Button>
              <Button variant="secondary" onClick={() => setSubpage("channel")}>
                <Megaphone size={20} aria-hidden="true" /> Kênh thông báo
              </Button>
            </div>
            {!!branchOptions.length && (
              <Field label="Chi nhánh của cuộc trò chuyện">
                <select
                  value={listBranch}
                  onChange={(e) => {
                    setListBranch(e.target.value);
                    setPage(1);
                  }}
                >
                  {branchChoices}
                </select>
              </Field>
            )}
            {conversations.isLoading ? (
              <Loading />
            ) : conversations.error ? (
              <ErrorBox
                error={conversations.error}
                retry={() => conversations.refetch()}
              />
            ) : !conversations.data?.length ? (
              <div className="hrm-empty">
                <MessageCircle size={35} />
                <h2>Chưa có cuộc trò chuyện nào</h2>
                <p>
                  Bắt đầu nhắn tin với đồng nghiệp để trao đổi công việc nhanh
                  hơn.
                </p>
              </div>
            ) : (
              conversations.data
                .filter((c) =>
                  `${c.title} ${c.members.map((m) => m.name).join(" ")}`
                    .toLocaleLowerCase("vi")
                    .includes(search.toLocaleLowerCase("vi")),
                )
                .map((c) => (
                  <button
                    className="hrm-conversation"
                    type="button"
                    key={c.id}
                    onClick={() => {
                      setSelected(c);
                      setMessagePage(1);
                    }}
                  >
                    {c.avatar_url ? (
                      <img
                        className="hrm-group-avatar"
                        src={c.avatar_url}
                        alt=""
                      />
                    ) : (
                      <MessageCircle size={23} />
                    )}
                    <span>
                      <strong>
                        {c.group
                          ? c.title
                          : c.members.find((m) => m.id !== me.id)?.name ||
                            c.title}
                      </strong>
                      <small>{c.last_message || "Chưa có tin nhắn"}</small>
                    </span>
                    <small>{date(c.updated_at)}</small>
                  </button>
                ))
            )}
            {(page > 1 || (conversations.data?.length ?? 0) >= 30) && (
              <div className="hrm-service-pagination list-pagination">
                <Button
                  variant="secondary"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Trước
                </Button>
                <span>Trang {page}</span>
                <Button
                  variant="secondary"
                  disabled={(conversations.data?.length || 0) < 30}
                  onClick={() => setPage(page + 1)}
                >
                  Sau
                </Button>
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="hrm-card chat-room">
          <div className="hrm-section-title chat-room-heading">
            {!selected.avatar_url && (
              <span className="chat-avatar">
                {selected.title.slice(0, 2).toUpperCase()}
              </span>
            )}
            {selected.avatar_url && (
              <img
                className="hrm-group-avatar"
                src={selected.avatar_url}
                alt=""
              />
            )}
            <h2>
              {selected.group
                ? selected.title
                : selected.members.find((m) => m.id !== me.id)?.name}
            </h2>
            {selected.group && (
              <small>
                {selected.members.length} thành viên ·
                {selected.privacy === "public" ? "Công khai" : "Riêng tư"}
              </small>
            )}
            {selected.group && selected.created_by === me.id && (
              <Button variant="secondary" onClick={() => setSettingsOpen(true)}>
                Cài đặt nhóm
              </Button>
            )}
          </div>
          <details>
            <summary>Thành viên ({selected.members.length})</summary>
            <p>{selected.members.map((m) => m.name).join(", ")}</p>
          </details>
          <div className="hrm-message-feed" aria-label="Nội dung trò chuyện">
            {selected.group && (
              <div className="chat-created">
                {selected.created_at && (
                  <span>{date(selected.created_at)}</span>
                )}
                <span>
                  <strong>
                    {selected.creator_name ??
                      selected.members.find((x) => x.id === selected.created_by)
                        ?.name ??
                      "Thành viên"}
                  </strong>{" "}
                  đã tạo nhóm {selected.title}
                </span>
              </div>
            )}
            {messages.isLoading ? (
              <Loading />
            ) : messages.error ? (
              <ErrorBox
                error={messages.error}
                retry={() => messages.refetch()}
              />
            ) : !messages.data?.length ? (
              <p>Chưa có tin nhắn trong trang này.</p>
            ) : (
              messages.data.map((m) => (
                <article
                  key={m.id}
                  className={`hrm-message ${m.sender_id === me.id ? "is-mine" : ""}`}
                >
                  <small>{m.sender_name}</small>
                  <p>{m.body}</p>
                  <ChatMessageExtra
                    cid={selected.id}
                    mid={m.id}
                    kind={m.kind}
                    payload={m.payload}
                    branch={selectedBranch}
                    refresh={() => messages.refetch()}
                  />
                  <small>
                    {date(m.created_at)} · {clock(m.created_at)}
                  </small>
                </article>
              ))
            )}
          </div>
          {(messagePage > 1 || (messages.data?.length ?? 0) >= 50) && (
            <div className="hrm-service-pagination list-pagination">
              <Button
                variant="secondary"
                disabled={(messages.data?.length || 0) < 50}
                onClick={() => setMessagePage(messagePage + 1)}
              >
                Tin cũ hơn
              </Button>
              <Button
                variant="secondary"
                disabled={messagePage === 1}
                onClick={() => setMessagePage(messagePage - 1)}
              >
                Tin mới hơn
              </Button>
            </div>
          )}
          <ChatComposer
            key={selected.id}
            cid={selected.id}
            branch={selectedBranch}
            onSent={async () => {
              setMessagePage(1);
              await messages.refetch();
              await conversations.refetch();
            }}
          />
        </section>
      )}
      <Modal
        open={!!create}
        title={create === "group" ? "Tạo nhóm làm việc" : "Tin nhắn mới"}
        onClose={() => setCreate(null)}
      >
        {create && (
          <Form
            label={create === "group" ? "Tạo nhóm" : "Bắt đầu trò chuyện"}
            disabled={
              (create !== "group" && !members.length) ||
              peers.isPending ||
              !!peers.error
            }
            onSubmit={async (form) => {
              const conversation = await api<Conversation>(
                "/mobile/conversations",
                "POST",
                {
                  members,
                  title: String(form.get("title") ?? ""),
                  group: create === "group",
                  privacy: form.get("privacy") ?? "private",
                  avatar_url:
                    create === "group" ? await groupAvatar(form) : undefined,
                },
                true,
                undefined,
                branchId,
              );
              if (listBranch !== branchId) {
                setListBranch(branchId);
                setPage(1);
              }
              setSelected(conversation);
              setMessagePage(1);
              setCreate(null);
              await queryClient.invalidateQueries({
                queryKey: ["mobile-conversations"],
              });
            }}
          >
            {create === "group" && (
              <>
                <Field label="Tên nhóm">
                  <input name="title" required maxLength={120} />
                </Field>
                <GroupOptions />
                <div className="hrm-peer-filters">
                  <Field label="Chi nhánh">
                    <select
                      value={branchId}
                      onChange={(e) => {
                        setPeerBranch(e.target.value);
                        setPeerDepartment("");
                        setMembers([]);
                      }}
                    >
                      {branchChoices}
                    </select>
                  </Field>
                  <Field label="Bộ phận">
                    <select
                      value={peerDepartment}
                      onChange={(e) => setPeerDepartment(e.target.value)}
                    >
                      <option value="">Tất cả bộ phận</option>
                      {[...departments].map(([id, name]) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Tìm nhân viên">
                    <input
                      type="search"
                      placeholder="Nhập ID, mã hoặc tên"
                      value={peerSearch}
                      onChange={(e) => setPeerSearch(e.target.value)}
                    />
                  </Field>
                </div>
                {branches.error && (
                  <ErrorBox
                    error={branches.error}
                    retry={() => branches.refetch()}
                  />
                )}
                <Button
                  type="button"
                  variant="secondary"
                  disabled={
                    !visiblePeers.length ||
                    (!allVisibleSelected && selectAllWouldExceedLimit)
                  }
                  onClick={() => {
                    const visibleIds = new Set(
                      visiblePeers.map((peer) => peer.id),
                    );
                    setMembers((current) =>
                      allVisibleSelected
                        ? current.filter((id) => !visibleIds.has(id))
                        : [...new Set([...current, ...visibleIds])],
                    );
                  }}
                >
                  {allVisibleSelected
                    ? "Bỏ chọn kết quả"
                    : "Chọn tất cả kết quả"}
                </Button>
                <small role="status">
                  Đã chọn {members.length}/49 người.
                  {selectAllWouldExceedLimit &&
                    " Có thể thu hẹp bộ lọc để chọn tất cả kết quả."}
                </small>
              </>
            )}
            <fieldset className="hrm-member-picker hrm-chat-peers">
              <legend>Chọn đồng nghiệp</legend>
              {peers.isPending ? (
                <Loading />
              ) : peers.error ? (
                <ErrorBox error={peers.error} retry={() => peers.refetch()} />
              ) : !visiblePeers.length ? (
                <p>Không tìm thấy người nhận phù hợp.</p>
              ) : (
                visiblePeers.map((peer) => (
                  <label key={peer.id}>
                    <input
                      type={create === "group" ? "checkbox" : "radio"}
                      name="peer"
                      checked={members.includes(peer.id)}
                      disabled={
                        create === "group" &&
                        members.length >= 49 &&
                        !members.includes(peer.id)
                      }
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setMembers((current) =>
                          create !== "group"
                            ? [peer.id]
                            : checked
                              ? [...current, peer.id]
                              : current.filter((id) => id !== peer.id),
                        );
                      }}
                    />
                    <span>
                      {peer.name}
                      {peer.code && <small> · {peer.code}</small>}
                    </span>
                  </label>
                ))
              )}
            </fieldset>
          </Form>
        )}
      </Modal>
      <Modal
        open={settingsOpen && !!selected}
        title="Cài đặt nhóm"
        onClose={() => setSettingsOpen(false)}
      >
        {selected && settingsOpen && (
          <Form
            label="Lưu cài đặt"
            onSubmit={async (form) => {
              const avatar = await groupAvatar(form);
              const updated = await api<Conversation>(
                `/mobile/conversations/${selected.id}`,
                "PATCH",
                {
                  privacy: form.get("privacy"),
                  avatar_url:
                    avatar ?? (form.has("remove_avatar") ? null : undefined),
                },
                true,
                undefined,
                selectedBranch,
              );
              setSelected(updated);
              setSettingsOpen(false);
              await queryClient.invalidateQueries({
                queryKey: ["mobile-conversations"],
              });
            }}
          >
            <GroupOptions conversation={selected} />
          </Form>
        )}
      </Modal>
    </div>
  );
}

type ServiceRequest = {
  id: string;
  name: string;
  kind:
    | "advance"
    | "salary_review"
    | "feedback"
    | "late_arrival"
    | "early_departure"
    | "leave_workplace"
    | "shift_cover"
    | "shift_rotation";
  amount_vnd: number | null;
  details: Record<string, string>;
  reason: string;
  status: string;
  decision_reason: string;
  version: number;
  created_at: string;
};
const requestKinds = {
  advance: "Tạm ứng lương",
  salary_review: "Đề nghị điều chỉnh lương",
  feedback: "Góp ý / báo lỗi",
  late_arrival: "Xin đi muộn",
  early_departure: "Xin về sớm",
  leave_workplace: "Xin phép ra ngoài",
  shift_cover: "Nhờ làm thay",
  shift_rotation: "Xoay ca",
};
const createKinds: ServiceRequest["kind"][] = [
  "advance",
  "salary_review",
  "feedback",
];
const requestStates: Record<string, string> = {
  pending: "Chờ xử lý",
  approved: "Đã chấp thuận",
  rejected: "Từ chối",
  cancelled: "Đã hủy",
};
export function EmployeeServiceRequests() {
  const { me } = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [kind, setKind] = useState<ServiceRequest["kind"] | null>(() =>
      createKinds.includes(searchParams.get("create") as ServiceRequest["kind"])
        ? (searchParams.get("create") as ServiceRequest["kind"])
        : null,
    ),
    [page, setPage] = useState(1),
    [decision, setDecision] = useState<{
      row: ServiceRequest;
      action: string;
    } | null>(null);
  const clientKey = useRef(crypto.randomUUID());
  const query = useQuery({
    queryKey: ["mobile-requests", me.branch.id, page],
    queryFn: () => api<ServiceRequest[]>(`/mobile/requests?page=${page}`),
  });
  return (
    <div className="hrm-page">
      <header className="hrm-page-title">
        <p>KHUB HRM · YÊU CẦU</p>
        <h1>
          {me.role === "owner" ? "Xử lý yêu cầu nhân viên" : "Yêu cầu của tôi"}
        </h1>
        <span>Tạm ứng, trao đổi về lương và góp ý cho cơ sở.</span>
      </header>
      {me.role === "employee" && (
        <section className="hrm-card hrm-request-shortcuts">
          {Object.entries(requestKinds)
            .filter(([k]) => createKinds.includes(k as ServiceRequest["kind"]))
            .map(([k, label]) => (
              <Button
                key={k}
                variant="secondary"
                onClick={() => {
                  clientKey.current = crypto.randomUUID();
                  setKind(k as ServiceRequest["kind"]);
                }}
              >
                <Plus size={17} />
                {label}
              </Button>
            ))}
        </section>
      )}
      <section className="hrm-card">
        <p className="hrm-muted">
          Chấp thuận yêu cầu là kết quả trao đổi. Tiền tạm ứng, chứng từ và đơn
          giá lương được quản lý ghi nhận riêng; hệ thống không tự trừ hoặc tăng
          lương.
        </p>
        {query.isLoading ? (
          <Loading />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : !query.data?.length ? (
          <div className="hrm-empty">
            <FileRequestIcon />
            <h2>Chưa có yêu cầu</h2>
            <p>Yêu cầu và kết quả xử lý sẽ xuất hiện tại đây.</p>
          </div>
        ) : (
          query.data.map((r) => (
            <article className="hrm-service-request" key={r.id}>
              <Badge tone={r.status === "approved" ? "green" : "amber"}>
                {requestStates[r.status]}
              </Badge>
              <h2>{requestKinds[r.kind]}</h2>
              {me.role === "owner" && <p>{r.name}</p>}
              {r.amount_vnd && (
                <strong>{r.amount_vnd.toLocaleString("vi-VN")}đ</strong>
              )}
              {!!Object.keys(r.details || {}).length && (
                <p>{Object.values(r.details).join(" · ")}</p>
              )}
              <p>{r.reason}</p>
              <small>
                {date(r.created_at)} · {clock(r.created_at)}
              </small>
              {r.decision_reason && <p>Kết quả: {r.decision_reason}</p>}
              {r.status === "pending" && (
                <div className="hrm-request-shortcuts">
                  {(me.role === "owner"
                    ? ["approve", "reject"]
                    : ["cancel"]
                  ).map((a) => (
                    <Button
                      key={a}
                      variant="secondary"
                      onClick={() => setDecision({ row: r, action: a })}
                    >
                      {a === "approve"
                        ? "Chấp thuận"
                        : a === "reject"
                          ? "Từ chối"
                          : "Hủy yêu cầu"}
                    </Button>
                  ))}
                </div>
              )}
            </article>
          ))
        )}
        <div className="hrm-service-pagination list-pagination">
          <Button
            disabled={page === 1}
            variant="secondary"
            onClick={() => setPage(page - 1)}
          >
            Trước
          </Button>
          <span>Trang {page}</span>
          <Button
            disabled={(query.data?.length || 0) < 30}
            variant="secondary"
            onClick={() => setPage(page + 1)}
          >
            Sau
          </Button>
        </div>
      </section>
      <Modal
        open={!!kind}
        title={kind ? requestKinds[kind] : "Yêu cầu"}
        onClose={() => setKind(null)}
      >
        {kind && (
          <Form
            label="Gửi yêu cầu"
            onSubmit={async (f) => {
              await api("/mobile/requests", "POST", {
                kind,
                amount_vnd: f.get("amount") ? Number(f.get("amount")) : null,
                reason: f.get("reason"),
                client_key: clientKey.current,
              });
              setKind(null);
              setPage(1);
              if (searchParams.get("center") === "1") {
                navigate("/employee/request-center");
                return;
              }
              if (searchParams.has("create"))
                setSearchParams({}, { replace: true });
              await query.refetch();
            }}
          >
            {kind !== "feedback" && (
              <Field
                label={
                  kind === "advance"
                    ? "Số tiền muốn tạm ứng (VND)"
                    : "Mức lương đề xuất (VND, tùy chọn)"
                }
              >
                <input
                  name="amount"
                  type="number"
                  min="1"
                  max="1000000000"
                  step="1"
                  required={kind === "advance"}
                />
              </Field>
            )}
            <Field label="Lý do và nội dung đề nghị">
              <textarea
                name="reason"
                minLength={10}
                maxLength={1000}
                required
                rows={4}
              />
            </Field>
          </Form>
        )}
      </Modal>
      <Modal
        open={!!decision}
        title="Xử lý yêu cầu"
        onClose={() => setDecision(null)}
      >
        {decision && (
          <Form
            label="Xác nhận"
            onSubmit={async (f) => {
              await api(
                `/mobile/requests/${decision.row.id}/decision`,
                "POST",
                {
                  action: decision.action,
                  version: decision.row.version,
                  reason: f.get("reason"),
                },
              );
              setDecision(null);
              await query.refetch();
            }}
          >
            <Field label="Lý do xử lý">
              <textarea
                name="reason"
                required
                minLength={10}
                maxLength={1000}
              />
            </Field>
          </Form>
        )}
      </Modal>
    </div>
  );
}
function FileRequestIcon() {
  return <Clock3 size={30} />;
}

export function EmployeePayHub() {
  const { me } = useWorkspace();
  const rates = useQuery({
    queryKey: ["mobile-wage-history", me.branch.id],
    queryFn: () =>
      api<
        {
          id: string;
          effective_day: string;
          hourly_vnd: number | null;
          monthly_vnd: number | null;
          reason: string;
        }[]
      >("/mobile/wage-history"),
  });
  return (
    <div className="hrm-page">
      <header className="hrm-page-title">
        <p>KHUB HRM · THU NHẬP CÁ NHÂN</p>
        <h1>Lương của tôi</h1>
        <span>Đơn giá, phiếu lương và các đề nghị đã gửi.</span>
      </header>
      <section className="hrm-card hrm-account-links">
        <Link to="/payroll">
          <span>Phiếu lương và số còn phải trả</span>
          <ArrowLeft className="hrm-arrow-forward" size={18} />
        </Link>
        <Link to="/employee/requests">
          <span>Tạm ứng và đề nghị điều chỉnh lương</span>
          <ArrowLeft className="hrm-arrow-forward" size={18} />
        </Link>
      </section>
      <section className="hrm-card">
        <h2>Lịch sử đơn giá</h2>
        <p className="hrm-muted">
          Mức theo ngày hiệu lực, không phải số lương thực nhận. Chưa áp dụng
          quy tắc tự động tăng lương.
        </p>
        {rates.isLoading ? (
          <Loading />
        ) : rates.error ? (
          <ErrorBox error={rates.error} retry={() => rates.refetch()} />
        ) : !rates.data?.length ? (
          <p>Chưa có đơn giá được cấu hình.</p>
        ) : (
          rates.data.map((r) => (
            <article className="hrm-service-request" key={r.id}>
              <strong>
                {(r.monthly_vnd ?? r.hourly_vnd ?? 0).toLocaleString("vi-VN")}đ/
                {r.monthly_vnd !== null ? "tháng" : "giờ"}
              </strong>
              <p>Hiệu lực từ {r.effective_day}</p>
              <small>{r.reason}</small>
            </article>
          ))
        )}
      </section>
      <section className="hrm-card">
        <h2>Lương đang giữ</h2>
        <p className="hrm-muted">
          Cơ sở chưa cấu hình sổ giữ lương riêng. Khoản còn phải trả trên phiếu
          lương không được coi là lương bị giữ.
        </p>
        <Link to="/employee/requests">Gửi yêu cầu đối soát với cơ sở</Link>
      </section>
    </div>
  );
}

type Session = {
  id: string;
  name: string;
  employee_id: string;
  start_at: string;
  end_at: string | null;
  status: string;
  correction_id: string | null;
  events: {
    kind: string;
    server_time: string;
    proof: Record<string, unknown>;
  }[];
};
const sessionStates: Record<string, string> = {
  open: "Đang mở ca",
  pending_review: "Chờ đối chiếu công",
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  abandoned: "Kết thúc ngoại lệ",
  cancelled: "Đã hủy",
};
export function EmployeeAttendanceHistory() {
  const { me } = useWorkspace();
  const [page, setPage] = useState(1),
    [selected, setSelected] = useState<Session | null>(null),
    [shareMessage, setShareMessage] = useState("");
  const query = useQuery({
    queryKey: ["mobile-attendance-history", me.branch.id, page],
    queryFn: () =>
      api<{ items: Session[]; total: number }>(
        `/attendance-device/sessions?page=${page}`,
      ),
  });
  return (
    <div className="hrm-page">
      <header className="hrm-page-title">
        <p>KHUB HRM · LỊCH SỬ CÔNG</p>
        <h1>Nhật ký ca làm</h1>
        <span>Thời gian ghi nhận và kết quả duyệt từng phiên.</span>
      </header>
      <section className="hrm-card">
        {query.isLoading ? (
          <Loading />
        ) : query.error ? (
          <ErrorBox error={query.error} retry={() => query.refetch()} />
        ) : !query.data?.items.length ? (
          <div className="hrm-empty">
            <Clock3 size={30} />
            <h2>Chưa có phiên chấm công</h2>
            <Link to="/attendance">Mở chấm công</Link>
          </div>
        ) : (
          query.data.items.map((s) => (
            <button
              className="hrm-conversation"
              key={s.id}
              type="button"
              onClick={() => {
                setSelected(s);
                setShareMessage("");
              }}
            >
              <Clock3 size={24} />
              <span>
                <strong>
                  {date(s.start_at)} · {clock(s.start_at)} →{" "}
                  {s.end_at ? clock(s.end_at) : "Đang mở"}
                </strong>
                <small>{sessionStates[s.status] || s.status}</small>
              </span>
            </button>
          ))
        )}
        <div className="hrm-service-pagination list-pagination">
          <Button
            variant="secondary"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Trước
          </Button>
          <span>Trang {page}</span>
          <Button
            variant="secondary"
            disabled={page * 30 >= (query.data?.total || 0)}
            onClick={() => setPage(page + 1)}
          >
            Sau
          </Button>
        </div>
      </section>
      <Modal
        open={!!selected}
        title="Chi tiết ca làm"
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="hrm-session-detail">
            <div className="hrm-session-result">
              <CheckCircle2 size={38} />
              <h2>
                {selected.end_at
                  ? "Bạn đã kết thúc phiên làm việc"
                  : "Phiên làm việc đang mở"}
              </h2>
              <Badge tone={selected.status === "approved" ? "green" : "amber"}>
                {sessionStates[selected.status] || selected.status}
              </Badge>
            </div>
            <dl>
              <div>
                <dt>Nhân viên</dt>
                <dd>{selected.name}</dd>
              </div>
              <div>
                <dt>Chi nhánh</dt>
                <dd>{me.branch.name}</dd>
              </div>
              <div>
                <dt>Vào ca</dt>
                <dd>
                  {date(selected.start_at)} · {clock(selected.start_at)}
                </dd>
              </div>
              <div>
                <dt>Ra ca</dt>
                <dd>
                  {selected.end_at
                    ? `${date(selected.end_at)} · ${clock(selected.end_at)}`
                    : "Chưa ra ca"}
                </dd>
              </div>
            </dl>
            <h3>Lịch sử xác minh</h3>
            {selected.events.map((e, i) => (
              <p key={i}>
                {e.kind === "in"
                  ? "Vào ca"
                  : e.kind === "out"
                    ? "Ra ca"
                    : "Kết thúc ngoại lệ"}{" "}
                · {date(e.server_time)} {clock(e.server_time)}
                <small>
                  {e.proof.face === "provider_matched"
                    ? "Camera đã khớp mẫu"
                    : e.kind === "abandon"
                      ? "Không có xác minh ra ca"
                      : "Thiết bị / vị trí theo kết quả server"}
                </small>
              </p>
            ))}
            <p className="hrm-muted">
              Giờ vào/ra không phải số giờ được trả lương. Khoảng nghỉ và công
              cần quản lý đối chiếu trước khi duyệt.
            </p>
            <Link to="/attendance?tab=requests">
              Xem yêu cầu và lịch sử duyệt
            </Link>
            <Button
              variant="secondary"
              onClick={async () => {
                const text = `Khub HRM · Ca làm ${date(selected.start_at)}: ${clock(selected.start_at)} → ${selected.end_at ? clock(selected.end_at) : "đang mở"}. ${sessionStates[selected.status] || selected.status}.`;
                try {
                  if (navigator.share)
                    await navigator.share({ title: "Ca làm Khub HRM", text });
                  else {
                    await navigator.clipboard.writeText(text);
                    setShareMessage(
                      "Đã sao chép thông tin ca, không kèm hồ sơ xác minh.",
                    );
                  }
                } catch {
                  setShareMessage("Chưa chia sẻ. Bạn có thể thử lại.");
                }
              }}
            >
              <Share2 size={18} />
              Chia sẻ thông tin ca
            </Button>
            {shareMessage && <p role="status">{shareMessage}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}
