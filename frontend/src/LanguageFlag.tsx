import type { Locale } from "./locale";

const flags: Record<Locale, string> = {
  vi: "🇻🇳",
  en: "🇬🇧",
  zh: "🇨🇳",
  ko: "🇰🇷",
};

export function LanguageFlag({ locale }: { locale: Locale }) {
  if (locale === "en") {
    return (
      <svg className="language-flag" viewBox="0 0 60 40" aria-hidden="true">
        <rect width="60" height="40" fill="#012169" />
        <path d="M0 0L60 40M60 0L0 40" stroke="#fff" strokeWidth="9" />
        <path d="M0 0L60 40M60 0L0 40" stroke="#C8102E" strokeWidth="3" />
        <path d="M30 0V40M0 20H60" stroke="#fff" strokeWidth="13" />
        <path d="M30 0V40M0 20H60" stroke="#C8102E" strokeWidth="7" />
      </svg>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`language-flag language-flag-${locale}`}
    >
      {flags[locale]}
    </span>
  );
}
