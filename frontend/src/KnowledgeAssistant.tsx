import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  Headset,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { Me } from "./types";
import { ProjectKnowledge } from "./pages/ProjectKnowledge";
import {
  SupportCodePanel,
  SupportFeedback,
  type SupportCode,
} from "./SupportFeatures";
import "./knowledge-assistant.css";

const AssistantContext = createContext<{
  open: boolean;
  panelId: string;
  toggle: (trigger: HTMLButtonElement) => void;
} | null>(null);

export function KnowledgeSupportButton({
  className = "",
}: {
  className?: string;
}) {
  const assistant = useContext(AssistantContext);
  if (!assistant) return null;
  return (
    <button
      type="button"
      className={`khub-guide-trigger ${className}`}
      aria-label="Hỗ trợ AI"
      aria-haspopup="dialog"
      aria-expanded={assistant.open}
      aria-controls={assistant.panelId}
      onClick={(event) => assistant.toggle(event.currentTarget)}
    >
      <Sparkles size={19} aria-hidden="true" />
      <span>Hỗ trợ</span>
    </button>
  );
}

export function KnowledgeAssistant({
  children,
  me,
}: {
  children: ReactNode;
  me: Me;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"chat" | "feedback" | "code">("chat");
  const [humanRequest, setHumanRequest] = useState(false);
  const [code, setCode] = useState<SupportCode | null>(null);
  const views = [
    { key: "chat", label: "Trợ lý AI", icon: Sparkles },
    { key: "feedback", label: "Góp ý", icon: MessageSquareText },
    { key: "code", label: "Mã hỗ trợ", icon: ShieldCheck },
  ] as const;
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) close.current?.focus();
  }, [open]);

  function dismiss() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <AssistantContext.Provider
      value={{
        open,
        panelId,
        toggle: (button) => {
          if (open) dismiss();
          else {
            trigger.current = button;
            setOpen(true);
          }
        },
      }}
    >
      {children}
      {createPortal(
        <section
          hidden={!open}
          id={panelId}
          className="khub-guide-panel"
          data-view={view}
          role="dialog"
          aria-label="Trợ lý AI KHub"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              dismiss();
            }
          }}
        >
          <header>
            {view === "chat" && (
              <span className="khub-guide-mark">
                <Sparkles size={20} aria-hidden="true" />
              </span>
            )}
            <strong>
              {view === "feedback"
                ? humanRequest
                  ? "Yêu cầu nhân viên hỗ trợ"
                  : "Góp ý, báo lỗi"
                : view === "code"
                  ? "Mã hỗ trợ"
                  : "Trợ lý AI KHub"}
            </strong>
            {view === "chat" && (
              <button
                type="button"
                aria-label="Gặp nhân viên hỗ trợ"
                title="Gặp nhân viên hỗ trợ"
                onClick={() => {
                  setHumanRequest(true);
                  setView("feedback");
                }}
              >
                <Headset size={20} aria-hidden="true" />
              </button>
            )}
            <button
              ref={close}
              type="button"
              aria-label="Đóng trợ lý"
              onClick={dismiss}
            >
              <X size={20} />
            </button>
          </header>
          <div className="khub-guide-body">
            <div hidden={view !== "chat"}>
              <ProjectKnowledge compact me={me} onNavigate={dismiss} />
            </div>
            <div hidden={view !== "feedback"}>
              <SupportFeedback code={code} humanRequest={humanRequest} />
            </div>
            {view === "code" && (
              <SupportCodePanel value={code} onChange={setCode} />
            )}
          </div>
          <nav className="khub-support-views" aria-label="Chức năng hỗ trợ">
            {views.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => {
                  setHumanRequest(false);
                  setView(key);
                }}
              >
                <Icon size={17} aria-hidden="true" />
                {label}
              </button>
            ))}
          </nav>
        </section>,
        document.body,
      )}
    </AssistantContext.Provider>
  );
}
