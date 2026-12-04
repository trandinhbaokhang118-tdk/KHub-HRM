import { useEffect, useRef, useState } from "react";
import { X, Sparkles } from "lucide-react";
import { ProjectKnowledge } from "./pages/ProjectKnowledge";
import "./knowledge-assistant.css";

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
      {open && (
        <section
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
            <span className="khub-guide-mark">K</span>
            <div>
              <strong>Trợ lý KHub</strong>
              <small>Hướng dẫn · Quy trình · Chính sách</small>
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
      )}
      <button
        ref={trigger}
        type="button"
        className="khub-guide-trigger"
        aria-label={open ? "Thu gọn trợ lý KHub" : "Hỏi AI KHub"}
        aria-expanded={open}
        aria-controls="khub-guide-panel"
        onClick={() => (open ? dismiss() : setOpen(true))}
      >
        <span>K</span>
        <Sparkles size={14} />
      </button>
    </aside>
  );
}
