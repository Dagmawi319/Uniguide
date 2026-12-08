export function BrandMark({ className = "brand-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path
        d="M3 14 20 6l17 8-17 8L3 14Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M10 18v10c5 5 15 5 20 0V18M36 15v13"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="m20 21-5 12 5-3 5 3-5-12Z" fill="currentColor" />
    </svg>
  );
}
