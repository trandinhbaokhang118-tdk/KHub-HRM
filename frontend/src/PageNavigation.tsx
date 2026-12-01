export function PageNavigation({
  page,
  pages,
  onChange,
  busy = false,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
  busy?: boolean;
}) {
  const controls = [
    ["«", "Trang đầu", 1, page <= 1],
    ["‹", "Trang trước", page - 1, page <= 1],
    ["›", "Trang sau", page + 1, page >= pages],
    ["»", "Trang cuối", pages, page >= pages],
  ] as const;
  const renderButton = ([
    symbol,
    label,
    target,
    boundary,
  ]: (typeof controls)[number]) => (
    <button
      key={label}
      type="button"
      aria-label={label}
      disabled={busy || boundary}
      onClick={() => onChange(target)}
    >
      {symbol}
    </button>
  );
  return (
    <nav className="page-navigation" aria-label="Điều hướng phân trang">
      {controls.slice(0, 2).map(renderButton)}
      <span aria-live="polite">
        {page} / {pages}
      </span>
      {controls.slice(2).map(renderButton)}
    </nav>
  );
}
