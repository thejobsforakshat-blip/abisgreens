import { useId } from "react";
import { plateFor } from "./plates";

const round = (value: number) => Math.round(value * 100) / 100;

// Points evenly spaced on a circle, rounded so server and browser draw identical markup.
const ring = (count: number, radius: number, offset = 0) =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + offset;
    return { x: round(50 + Math.cos(angle) * radius), y: round(50 + Math.sin(angle) * radius), turn: round((angle * 180) / Math.PI) };
  });

// A top-down drawing of the dish, used until real photos are available.
export default function PlateArt({ name, className = "", rim = false }: { name: string; className?: string; rim?: boolean }) {
  const rimId = `gold-rim-${useId().replace(/:/g, "")}`;
  const { shape, colors } = plateFor(name);
  const color = (i: number) => colors[i % colors.length];
  const bowl = shape === "curd" || shape === "soup";

  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <circle cx="50" cy="51.5" r="47" fill="#000" opacity="0.14" />
      {rim && (
        <defs>
          <linearGradient id={rimId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff1b8" />
            <stop offset="0.45" stopColor="#c9a03c" />
            <stop offset="1" stopColor="#8a6418" />
          </linearGradient>
        </defs>
      )}
      <circle cx="50" cy="50" r="47" fill="#ffffff" stroke={rim ? `url(#${rimId})` : "#e3e6df"} strokeWidth={rim ? 1.6 : 1} />
      <circle cx="50" cy="50" r={bowl ? 37 : 39} fill={bowl ? color(0) : "#f6f5ef"} stroke={bowl ? "#d7dbd2" : "none"} strokeWidth="4" />

      {shape === "soup" && (
        <>
          <path d="M34 50c4-14 30-16 32-2 1 10-16 13-20 5-3-7 8-12 12-7" fill="none" stroke={color(1)} strokeWidth="3" strokeLinecap="round" />
          {ring(5, 22, 0.4).map((p, i) => (
            <ellipse key={i} cx={p.x} cy={p.y} rx="3.5" ry="1.8" fill={color(2)} transform={`rotate(${p.turn} ${p.x} ${p.y})`} />
          ))}
        </>
      )}

      {shape === "curd" && ring(12, 18).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="2.4" fill={color(i % 2 ? 2 : 1)} />)}

      {shape === "salad" &&
        [...ring(11, 25), ...ring(7, 13, 0.5), { x: 50, y: 50, turn: 30 }].map((p, i) => (
          <ellipse key={i} cx={p.x} cy={p.y} rx="10" ry="6.5" fill={color(i)} stroke="#ffffff" strokeWidth="0.6" transform={`rotate(${p.turn + i * 23} ${p.x} ${p.y})`} />
        ))}

      {(shape === "pieces" || shape === "platter") && (
        <>
          {[...ring(shape === "platter" ? 8 : 6, 23), { x: 50, y: 50, turn: 0 }].map((p, i) => {
            const fill = shape === "platter" ? color(i) : color(i % 2);
            return (
              <g key={i}>
                <circle cx={p.x} cy={p.y + 1} r="10" fill="#000" opacity="0.15" />
                <circle cx={p.x} cy={p.y} r="10" fill={fill} />
                <circle cx={p.x - 3} cy={p.y - 3} r="3" fill="#fff" opacity="0.18" />
                <circle cx={p.x + 3} cy={p.y + 2} r="1.4" fill="#3a1d0c" opacity="0.45" />
              </g>
            );
          })}
          {ring(5, 36, 0.6).map((p, i) => (
            <ellipse key={i} cx={p.x} cy={p.y} rx="4.5" ry="2.2" fill={color(colors.length - 1)} transform={`rotate(${p.turn} ${p.x} ${p.y})`} />
          ))}
        </>
      )}
    </svg>
  );
}
