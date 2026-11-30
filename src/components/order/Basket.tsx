"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import Counter from "../reactbits/Counter";
import PlateArt from "./PlateArt";

export type Flight = { id: number; name: string; from: DOMRect };

const SIZE = 64;

// One dish flying from where it was added into the basket, on a short arc.
function Flyer({ flight, target, onLanded }: { flight: Flight; target: React.RefObject<HTMLElement | null>; onLanded: (id: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const to = target.current?.getBoundingClientRect();
    const { from } = flight;
    if (!to) return onLanded(flight.id);

    const start = { x: from.left + from.width / 2 - SIZE / 2, y: from.top + from.height / 2 - SIZE / 2 };
    const end = { x: to.left + to.width / 2 - SIZE / 2, y: to.top + to.height / 2 - SIZE / 2 };
    const timeline = gsap
      .timeline({ onComplete: () => onLanded(flight.id) })
      .set(ref.current, { x: start.x, y: start.y, scale: Math.min(1.6, Math.max(0.7, from.width / SIZE)), opacity: 1 })
      .to(ref.current, { x: end.x, duration: 0.85, ease: "power1.inOut" }, 0)
      // "back.in" lifts the dish a little before it drops, which draws the arc.
      .to(ref.current, { y: end.y, duration: 0.85, ease: "back.in(2.2)" }, 0)
      .to(ref.current, { scale: 0.3, rotate: 220, duration: 0.85, ease: "power2.in" }, 0)
      .to(ref.current, { opacity: 0, duration: 0.12 }, 0.75);
    return () => {
      timeline.kill();
    };
  }, [flight, target, onLanded]);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none fixed top-0 left-0 z-[70] opacity-0" style={{ width: SIZE, height: SIZE }}>
      <PlateArt name={flight.name} rim className="h-full w-full drop-shadow-[0_12px_14px_rgb(0_0_0/0.3)]" />
    </div>
  );
}

type Props = {
  count: number;
  total: number;
  flights: Flight[];
  onLanded: (id: number) => void;
  icon: React.RefObject<HTMLSpanElement | null>;
};

// Always in the page (only faded out while empty) so a flying dish always has somewhere to land.
export default function Basket({ count, total, flights, onLanded, icon }: Props) {
  const empty = count === 0;
  return (
    <>
      <a
        href="#your-order"
        inert={empty}
        aria-label={`Your order: ${count} ${count === 1 ? "item" : "items"}, ₹${total}. View order.`}
        className={`fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-sm items-center gap-3 rounded-full bg-foreground py-2 pr-5 pl-2 text-background shadow-[0_20px_40px_-12px_rgb(35_36_35/0.6)] transition-opacity duration-300 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:mx-0 ${empty ? "opacity-0" : "opacity-100"}`}
      >
        <span ref={icon} className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand text-foreground">
          <BasketIcon />
          <span className="absolute -top-1 -right-1 grid min-w-6 place-items-center rounded-full bg-background px-1.5 py-0.5 text-foreground ring-2 ring-foreground">
            <Counter value={count} fontSize={12} fontWeight={700} />
          </span>
        </span>
        <span className="flex flex-col leading-tight">
          <span className="text-[11px] tracking-[0.2em] text-background/70 uppercase">Your order</span>
          <Counter value={total} prefix="₹" locale="en-IN" fontSize={18} fontWeight={600} className="font-display" />
        </span>
        <span aria-hidden="true" className="ml-auto pl-3 text-sm font-semibold">
          View ↓
        </span>
      </a>
      {flights.map((flight) => (
        <Flyer key={flight.id} flight={flight} target={icon} onLanded={onLanded} />
      ))}
    </>
  );
}

function BasketIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10h18l-1.8 9.2a2 2 0 0 1-2 1.8H6.8a2 2 0 0 1-2-1.8z" />
      <path d="M7.5 10 11 3.5M16.5 10 13 3.5M9 14v3M12 14v3M15 14v3" />
    </svg>
  );
}
