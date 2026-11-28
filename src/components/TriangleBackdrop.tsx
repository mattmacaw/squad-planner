/**
 * Oversized, faint triangular geometry behind the main content, after the
 * Career Profile background (spec 11.6). Pure SVG, decorative only.
 */
export function TriangleBackdrop() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 1600 1000"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="#ffffff">
        <polygon points="-120,1000 520,-60 900,1000" opacity="0.10" />
        <polygon points="380,1000 980,140 1400,1000" opacity="0.07" />
        <polygon points="900,-80 1700,-80 1300,620" opacity="0.08" />
        <polygon points="1150,1000 1600,300 1750,1000" opacity="0.06" />
        <polygon points="-200,-100 380,-100 90,420" opacity="0.06" />
      </g>
      <g fill="#1b2336">
        <polygon points="640,1000 1080,420 1300,1000" opacity="0.05" />
        <polygon points="200,620 520,180 700,700" opacity="0.035" />
      </g>
    </svg>
  );
}
