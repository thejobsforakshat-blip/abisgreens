"use client";

import { menu } from "@/content";
import { RowAdd } from "./AddControl";
import PlateArt from "./PlateArt";
import { plateFor } from "./plates";

type Props = {
  course: number;
  onCourse: (index: number) => void;
  active: string;
  cart: Record<string, number>;
  onShow: (name: string) => void;
  onAdd: (name: string, from: HTMLElement) => void;
  onRemove: (name: string) => void;
  className?: string;
};

// The whole menu as a card beside the platter. Tapping a dish sets it on the platter; "+" adds it to the order.
export default function MenuPanel({ course, onCourse, active, cart, onShow, onAdd, onRemove, className = "" }: Props) {
  const list = menu[course].dishes;

  return (
    <aside aria-labelledby="full-menu" className={`z-20 flex flex-col rounded-[2rem] bg-white/80 p-4 shadow-[0_40px_80px_-40px_rgb(35_36_35/0.45)] ring-1 ring-white backdrop-blur-md sm:p-5 ${className}`}>
      <div className="flex items-baseline justify-between px-1">
        <h2 id="full-menu" className="font-display text-2xl">
          The full menu
        </h2>
        <span className="text-xs text-muted">Tap a dish to see it</span>
      </div>

      {/* Course switch: the dark pill slides under the chosen course. */}
      <div role="group" aria-label="Menu sections" className="relative mt-4 grid grid-cols-3 rounded-full bg-surface p-1">
        <span
          aria-hidden="true"
          className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-foreground shadow transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.25,1)]"
          style={{ transform: `translateX(${course * 100}%)` }}
        />
        {menu.map((group, index) => (
          <button
            key={group.course}
            type="button"
            aria-pressed={index === course}
            onClick={() => onCourse(index)}
            className="relative min-h-11 rounded-full px-2 text-[11px] leading-tight font-semibold transition-colors aria-pressed:text-background"
          >
            {group.course}
          </button>
        ))}
      </div>

      <ul
        data-lenis-prevent
        className="mt-3 -mr-2 min-h-0 flex-1 space-y-1 pr-2 xl:overflow-y-auto xl:[mask-image:linear-gradient(to_bottom,transparent,black_0.75rem,black_calc(100%-2.5rem),transparent)] xl:py-2"
      >
        {list.map((item, index) => {
          const current = item.name === active;
          const parts = plateFor(item.name).parts;
          return (
            <li
              key={`${course}-${item.name}`}
              data-dish
              className={`group relative flex animate-[pop_0.4s_ease-out_both] items-center gap-2 rounded-2xl p-1.5 transition-colors ${current ? "bg-brand-light/45" : "hover:bg-surface"}`}
              style={{ animationDelay: `${Math.min(index, 8) * 0.035}s` }}
            >
              {current && <span aria-hidden="true" className="absolute top-1/2 -left-1 h-7 w-1 -translate-y-1/2 rounded-full bg-brand-deep" />}
              <button type="button" aria-pressed={current} onClick={() => onShow(item.name)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <span data-plate className={`h-12 w-12 shrink-0 transition-transform duration-500 ${current ? "rotate-[30deg] scale-110" : "group-hover:rotate-12"}`}>
                  <PlateArt name={item.name} rim={current} className="h-full w-full" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-end gap-2">
                    <span className="line-clamp-2 text-sm leading-snug font-medium">{item.name}</span>
                    <span aria-hidden="true" className="mb-1 min-w-3 flex-1 border-b border-dotted border-foreground/30" />
                    <span className="font-display text-base whitespace-nowrap text-brand-deep">₹{item.price}</span>
                  </span>
                  {parts.length > 0 && <span className="mt-0.5 block truncate text-xs text-muted">{parts.join(" · ")}</span>}
                </span>
              </button>
              <RowAdd name={item.name} quantity={cart[item.name] ?? 0} onAdd={(from) => onAdd(item.name, from)} onRemove={() => onRemove(item.name)} />
            </li>
          );
        })}
      </ul>

      <p className="mt-2 px-1 text-[11px] leading-4 text-muted">Drawings, not photos. Ingredients follow the menu wording: ask about allergies.</p>
    </aside>
  );
}
