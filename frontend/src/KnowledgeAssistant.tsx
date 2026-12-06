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
import { MessageSquareText, ShieldCheck, Sparkles, X } from "lucide-react";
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
  branchHelp,
}: {
  children: ReactNode;
  branchHelp: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"chat" | "feedback" | "code">("chat");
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
                ? "Góp ý, báo lỗi"
                : view === "code"
                  ? "Mã hỗ trợ"
                  : "Trợ lý AI KHub"}
            </strong>
            {view === "chat" && branchHelp && (
              <button
                type="button"
                className="khub-guide-help"
                onClick={() => {
                  dismiss();
                  window.dispatchEvent(new Event("khub:open-support"));
                }}
              >
                Hướng dẫn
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
              <ProjectKnowledge compact />
            </div>
            <div hidden={view !== "feedback"}>
              <SupportFeedback code={code} />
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
                onClick={() => setView(key)}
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
