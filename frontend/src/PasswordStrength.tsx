import { useLocale } from "./locale";
import "./password-strength.css";

function passwordRequirements(value: string, minimumLength: number) {
  return [
    Array.from(value).length >= minimumLength,
    /\p{L}/u.test(value),
    /\p{Nd}/u.test(value),
    /[^\p{L}\p{N}\s]/u.test(value),
  ];
}
export function PasswordStrength({
  value,
  minimumLength = 8,
}: {
  value: string;
  minimumLength?: number;
}) {
  const { locale } = useLocale();
  const english = locale === "en";
  const checks = passwordRequirements(value, minimumLength);
  const count = checks.filter(Boolean).length;
  const level = Math.max(1, count);
  const labels = english
    ? ["Weak", "Fair", "Almost ready", "Meets requirements"]
    : ["Yếu", "Trung bình", "Gần đạt", "Đủ mạnh theo yêu cầu"];
  const requirements = english
    ? [
        `At least ${minimumLength} characters`,
        "Contains a letter",
        "Contains a number",
        "Contains a special character",
      ]
    : [
        `Ít nhất ${minimumLength} ký tự`,
        "Có chữ cái",
        "Có chữ số",
        "Có ký tự đặc biệt",
      ];
  return (
    <div className={`password-strength password-strength--${level}`}>
      <div className="password-strength-heading" aria-live="polite">
        {english ? "Password strength" : "Độ mạnh mật khẩu"}:{" "}
        <strong>
          {value ? labels[level - 1] : english ? "Not entered" : "Chưa nhập"}
        </strong>{" "}
        · {count}/4
      </div>
      <div
        className="password-strength-track"
        role="meter"
        aria-label={
          english
            ? "Password requirements met"
            : "Mức độ đáp ứng yêu cầu mật khẩu"
        }
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={count}
        aria-valuetext={`${count}/4`}
      >
        <span style={{ width: `${Math.max(count, value ? 0.3 : 0) * 25}%` }} />
      </div>
      <ul>
        {requirements.map((text, i) => (
          <li key={text} className={checks[i] ? "is-met" : ""}>
            <span aria-hidden="true">{checks[i] ? "✓" : "○"}</span> {text}
            <span className="sr-only">
              {checks[i]
                ? english
                  ? ": met"
                  : ": đã đạt"
                : english
                  ? ": missing"
                  : ": chưa đạt"}
            </span>
          </li>
        ))}
      </ul>
      <small>
        {english
          ? "Avoid names, birthdays and reused passwords. This meter checks composition, not breach exposure."
          : "Tránh tên, ngày sinh và mật khẩu đã dùng. Thanh đánh giá kiểm tra điều kiện, chưa kiểm tra mật khẩu bị lộ."}
      </small>
    </div>
  );
}
