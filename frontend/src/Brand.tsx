/** Shared KHub identity from the approved folded-ribbon artwork. */
export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <img
      src="/icons/khub-app.png?v=2"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className="khub-mark"
    />
  );
}

export function BrandLogo({
  light = false,
  compact = false,
}: {
  light?: boolean;
  compact?: boolean;
}) {
  return (
    <span
      className={`khub-logo${light ? " khub-logo--light" : ""}${compact ? " khub-logo--compact" : ""}`}
    >
      <img
        src="/branding/khub-wordmark.png?v=2"
        alt="KHub"
        className="khub-wordmark"
      />
    </span>
  );
}
