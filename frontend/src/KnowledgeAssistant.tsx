import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { ProjectKnowledge } from "./pages/ProjectKnowledge";
import "./knowledge-assistant.css";

function BotIcon() {
  return (
    <svg
      className="khub-bot-icon"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M24 12V7"
        stroke="#9158df"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="24" cy="5" r="3" fill="#ffbc42" />
      <rect x="7" y="13" width="34" height="27" rx="11" fill="#8359e8" />
      <path
        d="M24 13h6a11 11 0 0 1 11 11v5a11 11 0 0 1-11 11h-6V13Z"
        fill="#39bfe5"
      />
      <rect x="12" y="18" width="24" height="15" rx="7" fill="#fff" />
      <circle cx="19" cy="25" r="2.5" fill="#6c4fd0" />
      <circle cx="29" cy="25" r="2.5" fill="#078eae" />
      <rect x="2" y="22" width="5" height="10" rx="2.5" fill="#fa8674" />
      <rect x="41" y="22" width="5" height="10" rx="2.5" fill="#ffbc42" />
      <path
        d="M21 36h6"
        stroke="white"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function KnowledgeAssistant() {
  const [open, setOpen] = useState(false);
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
    <aside className="khub-guide-widget" aria-label="Trợ lý hướng dẫn KHub">
      {
        <section
          hidden={!open}
          id="khub-guide-panel"
          className="khub-guide-panel"
          role="dialog"
          aria-label="Hỏi AI KHub"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              dismiss();
            }
          }}
        >
          <header>
            <span className="khub-guide-mark">
              <BotIcon />
            </span>
            <div>
              <strong>Trợ lý KHub</strong>
            </div>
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
            <ProjectKnowledge compact />
          </div>
        </section>
      }
      <button
        ref={trigger}
        type="button"
        className="khub-guide-trigger"
        aria-label={open ? "Thu gọn trợ lý KHub" : "Hỏi AI KHub"}
        aria-expanded={open}
        aria-controls="khub-guide-panel"
        onClick={() => (open ? dismiss() : setOpen(true))}
      >
        <BotIcon />
      </button>
    </aside>
  );
}
