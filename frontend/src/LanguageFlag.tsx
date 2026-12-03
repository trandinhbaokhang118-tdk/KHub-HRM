import type { Locale } from "./locale";

const star =
  "0,-10 2.245,-3.09 9.511,-3.09 3.633,1.18 5.878,8.09 0,3.82 -5.878,8.09 -3.633,1.18 -9.511,-3.09 -2.245,-3.09";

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
    <svg className="language-flag" viewBox="0 0 60 40" aria-hidden="true">
      {locale === "vi" && (
        <>
          <rect width="60" height="40" fill="#da251d" />
          <polygon
            points={star}
            transform="translate(30 20) scale(1.2)"
            fill="#ff0"
          />
        </>
      )}
      {locale === "zh" && (
        <>
          <rect width="60" height="40" fill="#de2910" />
          <g fill="#ffde00">
            <polygon points={star} transform="translate(10 10) scale(.6)" />
            <polygon
              points={star}
              transform="translate(20 4) rotate(23) scale(.2)"
            />
            <polygon
              points={star}
              transform="translate(24 8) rotate(45) scale(.2)"
            />
            <polygon
              points={star}
              transform="translate(24 14) rotate(70) scale(.2)"
            />
            <polygon
              points={star}
              transform="translate(20 18) rotate(20) scale(.2)"
            />
          </g>
        </>
      )}
      {locale === "ko" && (
        <>
          <rect width="60" height="40" fill="#fff" />
          <g transform="translate(30 20) rotate(34)">
            <path
              d="M-10 0a10 10 0 0 1 20 0a5 5 0 0 1-10 0a5 5 0 0 0-10 0"
              fill="#cd2e3a"
            />
            <path
              d="M-10 0a5 5 0 0 1 10 0a5 5 0 0 0 10 0a10 10 0 0 1-20 0"
              fill="#0047a0"
            />
          </g>
          <g stroke="#111" strokeWidth="1.8">
            <path d="M9 9l6-6m-4 8l6-6m-4 8l6-6M41 33l2-2m2-2l2-2m-4 8l2-2m2-2l2-2m-4 8l2-2m2-2l2-2M9 31l6 6m-4-8l2 2m2 2l2 2m-4-8l6 6M41 7l2 2m2 2l2 2m-4-8l6 6m-4-8l2 2m2 2l2 2" />
          </g>
        </>
      )}
    </svg>
  );
}
