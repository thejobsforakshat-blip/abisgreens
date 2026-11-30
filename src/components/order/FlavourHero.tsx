"use client";

import { useEffect, useRef, useState } from "react";
import { menu, restaurant } from "@/content";
import { usePrefersReducedMotion } from "../motion/usePrefersReducedMotion";
import { FeatureAdd } from "./AddControl";
import { Greens, MarbleRing, Pizza, RING_INNER, Salad, Spoon } from "./heroArt";
import MenuPanel from "./MenuPanel";
import PlateArt from "./PlateArt";
import { plateFor } from "./plates";

const STEP_MS = 1900;
const SLOTS = 5;

// Bowls ride on the middle of the marble band. Sizes are shares of the ring's width.
const TRACK = round(((1 + RING_INNER) / 2) * 50);
const BOWL = 25;
const FRONT_BOWL = 36;

function round(value: number) {
  return Math.round(value * 100) / 100;
}

const mod = (value: number, by: number) => ((value % by) + by) % by;

// The dishes on the platter when the page opens. Picking any other dish from the menu swaps it on.
const starters = ["Hara Bhara Kebab", "Tandoori Shahi Aloo", "Tomato Soup", "Fresh & Healthy", "Dahi Kebab"];
// One tint of the logo green per platter seat; text stays charcoal on all of them.
const tints = ["#cfe9b3", "#e9f4c9", "#dfe9d4", "#d4efe0", "#e6f3d9"];

const dishes = menu.flatMap((group, course) => group.dishes.map((dish) => ({ ...dish, course })));
const find = (name: string) => dishes.find((dish) => dish.name === name)!;

const wavy = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="28"><path d="M0 14c20-12 20 12 40 0s20 12 40 0" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5"/></svg>',
)}")`;

const caps = "text-xs font-semibold uppercase tracking-[0.3em] text-brand-deep";
// On wide screens the menu card takes the left 24rem and the dish details the right 18rem; the platter centres in between.
const middle = "xl:left-[calc(24rem+(100%_-_42rem)/2)]";

export default function FlavourHero({
  cart,
  onAdd,
  onRemove,
}: {
  cart: Record<string, number>;
  onAdd: (name: string, from: HTMLElement) => void;
  onRemove: (name: string) => void;
}) {
  const [slots, setSlots] = useState(starters);
  const [turn, setTurn] = useState(0);
  const [course, setCourse] = useState(0);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [visible, setVisible] = useState(true);
  const reduced = usePrefersReducedMotion();
  const section = useRef<HTMLElement>(null);
  const front = useRef<HTMLButtonElement>(null);

  const active = mod(turn, SLOTS);
  const dish = find(slots[active]);
  const parts = plateFor(dish.name).parts;
  const running = !paused && !holding && !reduced && visible;

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setTurn((value) => value + 1), STEP_MS);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.15 });
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);

  // Turn the platter the short way to a seat.
  function turnTo(seat: number) {
    let steps = mod(seat - active, SLOTS);
    if (steps > SLOTS / 2) steps -= SLOTS;
    setTurn(turn + steps);
  }

  // A dish picked from the menu: bring it to the front, or set it on the next seat and turn it in.
  function show(name: string) {
    setPaused(true);
    const seat = slots.indexOf(name);
    if (seat >= 0) {
      turnTo(seat);
    } else {
      const next = mod(active + 1, SLOTS);
      setSlots(slots.map((item, index) => (index === next ? name : item)));
      setTurn(turn + 1);
    }
    // On phones the platter sits above the menu, so bring it back into view.
    if (!window.matchMedia("(min-width: 80rem)").matches) {
      section.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    }
  }

  // Hovering or focusing the details holds the platter, so the dish cannot change under the finger.
  const hold = {
    onPointerEnter: () => setHolding(true),
    onPointerLeave: () => setHolding(false),
    onFocus: () => setHolding(true),
    onBlur: () => setHolding(false),
  };

  return (
    <section
      ref={section}
      aria-roledescription="carousel"
      aria-label="Dishes on the platter"
      className="relative overflow-hidden text-foreground transition-colors duration-1000"
      style={{ backgroundColor: tints[active] }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundImage: wavy }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgb(0_0_0/0.22))]" />

      {/* Table props at the edges. The left ones give way to the menu card on wide screens. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden md:block">
        <Greens className="absolute -top-2 -left-14 w-44 translate-y-[4.5rem] rotate-12 lg:translate-y-12 xl:hidden" />
        <Salad className="absolute top-[70svh] -left-14 w-40 drop-shadow-xl xl:hidden" />
        <Spoon className="absolute top-[78svh] left-6 h-44 -rotate-[34deg] drop-shadow-lg xl:hidden" />
        <Greens className="absolute top-[13svh] -right-10 w-36 -rotate-45" />
        <Pizza className="absolute top-[max(70svh,32rem)] -right-32 w-60 rotate-12 drop-shadow-2xl" />
        <Spoon className="absolute top-[max(78svh,35rem)] right-4 h-44 rotate-[34deg] drop-shadow-lg" />
      </div>

      {/* On phones the bottom 5rem is kept for the basket bar. */}
      <div className="relative flex min-h-[max(100svh,44rem)] flex-col items-center pt-28 pb-20 sm:pb-0 md:pt-32">
        {/* The dish on the front seat */}
        <div
          {...hold}
          aria-live={running ? "off" : "polite"}
          className="relative z-20 mt-2 max-w-md px-6 text-center xl:absolute xl:top-[24%] xl:right-[max(2rem,3vw)] xl:mt-0 xl:w-64 xl:px-0 xl:text-left"
        >
          <p className={caps}>{menu[dish.course].course}</p>
          <h2 key={dish.name} className="mt-2 animate-[pop_0.5s_ease-out_both] font-display text-3xl leading-tight xl:text-4xl">
            {dish.name}
          </h2>
          <p className="mt-1 text-sm leading-5 xl:mt-3 xl:leading-6">{dish.note ?? "Freshly made in our kitchen."}</p>

          {parts.length > 0 && (
            <>
              <p className={`${caps} mt-4 hidden xl:block`}>What&apos;s inside</p>
              <ul key={dish.name} className="mt-2 flex flex-wrap justify-center gap-1.5 xl:justify-start">
                {parts.map((part, index) => (
                  <li
                    key={part}
                    className="animate-[pop_0.45s_ease-out_both] rounded-full border border-foreground/15 bg-white/75 px-3 py-1 text-xs font-medium"
                    style={{ animationDelay: `${index * 0.07}s` }}
                  >
                    {part}
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="mt-4 xl:mt-6">
            <FeatureAdd
              name={dish.name}
              price={dish.price}
              quantity={cart[dish.name] ?? 0}
              onAdd={(from) => onAdd(dish.name, front.current ?? from)}
              onRemove={() => onRemove(dish.name)}
            />
          </div>
        </div>

        {/* Title sits behind the platter, so the front bowl overlaps it */}
        <h1 className="absolute inset-x-0 bottom-[calc(4%+5rem)] z-0 sm:bottom-[4%] text-center font-display text-[min(10vw,6.5rem)] leading-none font-semibold whitespace-nowrap xl:right-[18rem] xl:left-[24rem] xl:text-[min(5.6vw,6.5rem)]">
          {restaurant.name} Menu
        </h1>

        {/* --s is the platter width. On wide screens it runs off the top edge, and the front bowl lands on the title. */}
        <div
          className={`relative z-10 mt-auto mb-[calc(max(4.5rem,10svh)+0.06*var(--s))] aspect-square w-(--s) shrink-0 [--s:min(80vw,38svh)] md:[--s:min(64vw,44svh)] xl:absolute xl:bottom-[calc(14svh+0.11*var(--s))] xl:mb-0 xl:-translate-x-1/2 xl:[--s:min(calc(100vw_-_46rem),88svh)] ${middle}`}
          style={{ containerType: "inline-size" }}
        >
          <MarbleRing turn={turn} />
          {slots.map((name, seat) => {
            // Seat 90° is the front. Each step moves a bowl 72° clockwise.
            const angle = 90 + (turn - seat) * (360 / SLOTS);
            const isFront = seat === active;
            return (
              <button
                key={seat}
                ref={isFront ? front : undefined}
                type="button"
                aria-label={`Show ${name}`}
                aria-current={isFront}
                onClick={() => {
                  setCourse(find(name).course);
                  turnTo(seat);
                }}
                className="absolute top-1/2 left-1/2 rounded-full transition-transform duration-1000 ease-[cubic-bezier(0.65,0,0.25,1)] motion-reduce:transition-none"
                style={{
                  width: `${BOWL}cqw`,
                  height: `${BOWL}cqw`,
                  margin: `-${BOWL / 2}cqw 0 0 -${BOWL / 2}cqw`,
                  transform: `rotate(${angle}deg) translateX(${TRACK}cqw) rotate(${-angle}deg) scale(${isFront ? round(FRONT_BOWL / BOWL) : 1})`,
                  zIndex: isFront ? 10 : 1,
                }}
              >
                {/* Keyed by dish, so a newly seated dish drops in with a pop. */}
                <PlateArt key={name} name={name} rim className="h-full w-full animate-[pop_0.6s_ease-out_both] drop-shadow-[0_14px_18px_rgb(0_0_0/0.3)]" />
              </button>
            );
          })}
        </div>

        {!reduced && (
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            className={`${caps} absolute bottom-[5.5rem] left-1/2 z-30 min-h-9 sm:bottom-2 -translate-x-1/2 rounded-full bg-white/70 px-4 ${middle}`}
          >
            {paused ? "Play" : "Pause"}
          </button>
        )}
      </div>

      <MenuPanel
        course={course}
        onCourse={setCourse}
        active={dish.name}
        cart={cart}
        onShow={(name) => show(name)}
        onAdd={onAdd}
        onRemove={onRemove}
        className="relative mx-4 mb-28 sm:mx-auto sm:max-w-xl xl:absolute xl:top-28 xl:bottom-8 xl:left-8 xl:m-0 xl:w-[22rem] xl:max-w-none"
      />
    </section>
  );
}
