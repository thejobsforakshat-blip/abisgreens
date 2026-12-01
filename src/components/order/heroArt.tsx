import { useId } from "react";
import Image from "next/image";

// Drawn table props for the carousel hero: marble ring, greens, salad, pizza and gold spoons.

// Inner radius as a share of the outer radius, matching public/images/marble-ring.svg (160 / 198).
export const RING_INNER = 160 / 198;

// The marble turns; its shadow and the overhead light stay put, as they would on a real table.
export function MarbleRing({ turn }: { turn: number }) {
  return (
    <div aria-hidden="true" className="absolute inset-0">
      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full translate-y-[2.5%] overflow-visible">
        <defs>
          <filter id="ring-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>
        <circle cx="200" cy="200" r="179" fill="none" stroke="#000" strokeOpacity="0.32" strokeWidth="38" filter="url(#ring-shadow)" />
      </svg>
      <Image
        src="/images/marble-ring.svg"
        alt=""
        width={400}
        height={400}
        unoptimized
        loading="eager"
        className="absolute inset-0 h-full w-full transition-transform duration-1000 ease-[cubic-bezier(0.65,0,0.25,1)] will-change-transform motion-reduce:transition-none"
        style={{ transform: `rotate(${turn * 72}deg)` }}
      />
      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full">
        <defs>
          <radialGradient id="ring-light" cx="35%" cy="25%" r="80%">
            <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.12" />
          </radialGradient>
        </defs>
        <circle cx="200" cy="200" r="179" fill="none" stroke="url(#ring-light)" strokeWidth="38" />
        {/* Rounded edges: light on the outer rim, a thin shade on the inner rim. */}
        <circle cx="200" cy="200" r="197" fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth="1.5" />
        <circle cx="200" cy="200" r="195" fill="none" stroke="#000" strokeOpacity="0.08" strokeWidth="3" />
        <circle cx="200" cy="200" r="161" fill="none" stroke="#000" strokeOpacity="0.16" strokeWidth="2.5" />
        <circle cx="200" cy="200" r="163" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="1" />
      </svg>
    </div>
  );
}

const leaf = "M0 0C10-16 32-14 42 0 32 14 10 16 0 0Z";

export function Greens({ className }: { className: string }) {
  const leaves = [
    [70, 70, -150, "#3d7a16"], [70, 70, -95, "#64bc1f"], [70, 70, -35, "#4f9a2f"], [70, 70, 25, "#7fc93d"],
    [70, 70, 85, "#3d7a16"], [70, 70, 145, "#64bc1f"], [68, 66, -5, "#9dda5b"], [72, 74, 190, "#4f9a2f"],
  ] as const;
  return (
    <svg viewBox="0 0 140 140" aria-hidden="true" className={className}>
      {leaves.map(([x, y, turn, fill], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(1.45)`}>
          <path d={leaf} fill={fill} />
          <path d="M2 0H36" stroke="#e4f5d0" strokeWidth="0.8" />
        </g>
      ))}
    </svg>
  );
}

export function Salad({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <circle cx="50" cy="50" r="46" fill="#fff" />
      {[[34, 36, "#64bc1f"], [62, 32, "#9dda5b"], [68, 60, "#4f9a2f"], [42, 66, "#7fc93d"], [50, 48, "#3d7a16"]].map(([x, y, fill], i) => (
        <path key={i} d={leaf} fill={fill as string} transform={`translate(${x} ${y}) rotate(${i * 67}) scale(0.62) translate(-21 0)`} />
      ))}
      {[[36, 52], [60, 46], [54, 70]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="7" fill="#e2483a" />
          <circle cx={x - 2} cy={y - 2} r="2" fill="#fff" opacity="0.45" />
        </g>
      ))}
    </svg>
  );
}

export function Pizza({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <circle cx="50" cy="50" r="47" fill="#d99a45" />
      <circle cx="50" cy="50" r="40" fill="#c8402a" />
      <circle cx="50" cy="50" r="37" fill="#f6d57a" />
      <path d="M50 3v94M3 50h94M17 17l66 66M83 17 17 83" stroke="#b9772c" strokeWidth="0.7" opacity="0.55" />
      {[[32, 34], [66, 31], [70, 63], [34, 68], [52, 50]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="6" fill="#d24b33" />
      ))}
      {[[46, 28, 20], [72, 46, 100], [55, 73, 200], [28, 50, 290], [44, 57, 60]].map(([x, y, turn]) => (
        <path key={`${x}${y}`} d={leaf} fill="#3d7a16" transform={`translate(${x} ${y}) rotate(${turn}) scale(0.3)`} />
      ))}
    </svg>
  );
}

export function Spoon({ className }: { className: string }) {
  const gold = `gold-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 40 160" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={gold} x1="0" x2="1">
          <stop offset="0" stopColor="#9c7420" />
          <stop offset="0.45" stopColor="#ffe9a3" />
          <stop offset="1" stopColor="#b98a2b" />
        </linearGradient>
      </defs>
      <path d="M17 52h6l3 90c0 8-12 8-12 0Z" fill={`url(#${gold})`} />
      <ellipse cx="20" cy="30" rx="17" ry="28" fill={`url(#${gold})`} />
      <ellipse cx="20" cy="30" rx="11" ry="21" fill="#000" opacity="0.1" />
    </svg>
  );
}
