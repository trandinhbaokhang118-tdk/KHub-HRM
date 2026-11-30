import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

export function EmployeeBackButton({
  fallback = "/employee",
  onBack,
  className = "",
}: {
  fallback?: string;
  onBack?: () => void;
  className?: string;
}) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className={`employee-back-button ${className}`}
      aria-label="Quay lại"
      onClick={() => {
        if (onBack) onBack();
        else if (window.history.state?.idx > 0) navigate(-1);
        else navigate(fallback, { replace: true });
      }}
    >
      <ChevronLeft size={24} strokeWidth={2.5} aria-hidden="true" />
    </button>
  );
}
