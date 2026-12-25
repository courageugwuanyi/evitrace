const MARK_SRC = "/icons/evitrace-mark.png?v=20261225";
const WORDMARK_SRC = "/icons/evitrace-wordmark.png?v=20261225";
const WORDMARK_RATIO = 695 / 160;

export function BrandMark({ size = 32, alt = "Evitrace" }: { size?: number; alt?: string }) {
  return (
    <img src={MARK_SRC} alt={alt} width={size} height={size} className="shrink-0 object-contain" />
  );
}

/** Mark plus wordmark. The wordmark is a mask, so it follows the text colour in light and dark. */
export function BrandLogo({ size = 30 }: { size?: number }) {
  const height = Math.round(size * 0.6);
  return (
    <span role="img" aria-label="Evitrace" className="inline-flex shrink-0 items-center gap-2">
      <BrandMark size={size} alt="" />
      <span
        aria-hidden
        className="block"
        style={{
          width: Math.round(height * WORDMARK_RATIO),
          height,
          background: "var(--ev-navy)",
          mask: `url("${WORDMARK_SRC}") center / contain no-repeat`,
          WebkitMask: `url("${WORDMARK_SRC}") center / contain no-repeat`,
        }}
      />
    </span>
  );
}
