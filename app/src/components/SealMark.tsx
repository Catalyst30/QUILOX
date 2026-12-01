/** A wax seal. `open` splits it in two, which is how the UI shows a bid window moving from sealed to revealed. */
export default function SealMark({ size = 40, open = false, label }: { size?: number; open?: boolean; label?: string }) {
  return (
    <svg
      className={`seal${open ? " open" : ""}`}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role={label ? "img" : "presentation"}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <clipPath id="clip-l"><rect x="0" y="0" width="50" height="100" /></clipPath>
        <clipPath id="clip-r"><rect x="50" y="0" width="50" height="100" /></clipPath>
      </defs>
      {[["half-l", "clip-l"], ["half-r", "clip-r"]].map(([cls, clip]) => (
        <g key={cls} className={cls} clipPath={`url(#${clip})`}>
          <path
            d="M50 6c9 0 13 6 21 7s14 8 13 17c-1 8 6 12 6 20s-7 12-6 20c1 9-5 16-13 17-8 1-12 8-21 8s-13-7-21-8c-8-1-14-8-13-17 1-8-6-12-6-20s7-12 6-20c-1-9 5-16 13-17 8-1 12-7 21-7z"
            fill="var(--wax)"
          />
          <circle cx="50" cy="50" r="27" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="2" />
          <text x="50" y="63" textAnchor="middle" fontFamily="Georgia, serif" fontSize="38" fontWeight="700" fill="rgba(255,255,255,.92)">Q</text>
        </g>
      ))}
    </svg>
  );
}
