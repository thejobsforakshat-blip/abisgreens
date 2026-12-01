"use client";

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { menu, restaurant } from "@/content";
import { usePrefersReducedMotion } from "../motion/usePrefersReducedMotion";
import Basket, { type Flight } from "./Basket";
import { getCart, getServerCart, subscribeCart, updateCart } from "./cartStore";
import FlavourHero from "./FlavourHero";
import PlateArt from "./PlateArt";

const dishes = menu.flatMap((group) => group.dishes);
const MAX = 20;
const stepper = "h-8 w-8 rounded-full border border-foreground/20 font-semibold hover:border-brand";

// Nothing is sent from this page: the order goes to the restaurant only when the guest texts or calls.
export default function OrderExperience() {
  const cart = useSyncExternalStore(subscribeCart, getCart, getServerCart);
  const [flights, setFlights] = useState<Flight[]>([]);
  const basketIcon = useRef<HTMLSpanElement>(null);
  const flightId = useRef(0);
  const reduced = usePrefersReducedMotion();

  const lines = dishes.filter((item) => cart[item.name]).map((item) => ({ ...item, quantity: cart[item.name] }));
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, line) => sum + line.quantity * line.price, 0);
  const message = `Order request for ${restaurant.name}: ${lines.map((line) => `${line.quantity} x ${line.name}`).join(", ")}. Menu total Rs.${total}. My name and address: `;
  const number = `+91${restaurant.deliveryPhones[0]}`;

  function change(name: string, by: number) {
    updateCart((current) => {
      const quantity = Math.min(MAX, Math.max(0, (current[name] ?? 0) + by));
      const next = { ...current, [name]: quantity };
      if (!quantity) delete next[name];
      return next;
    });
  }

  // Adding a dish counts at once, and a copy of the plate flies from where it was tapped into the basket.
  function add(name: string, from: HTMLElement) {
    change(name, 1);
    if (reduced) return;
    const plate = from.closest("[data-dish]")?.querySelector("[data-plate]") ?? from;
    flightId.current += 1;
    setFlights((current) => [...current, { id: flightId.current, name, from: plate.getBoundingClientRect() }]);
  }

  const landed = useCallback((id: number) => {
    setFlights((current) => current.filter((flight) => flight.id !== id));
    gsap.fromTo(basketIcon.current, { scale: 1.3 }, { scale: 1, duration: 0.7, ease: "elastic.out(1, 0.4)" });
  }, []);

  return (
    <>
      <FlavourHero cart={cart} onAdd={add} onRemove={(name) => change(name, -1)} />

      <section id="your-order" className="bg-surface px-6 pt-16 pb-32">
        <h2 className="text-center font-display text-4xl">Your order</h2>
        <div className="mx-auto mt-10 grid max-w-5xl items-start gap-10 md:grid-cols-2">
          <div className="mx-auto flex aspect-square w-full max-w-sm flex-wrap content-center items-center justify-center gap-2 rounded-full border-[10px] border-foreground/80 bg-background p-8">
            {lines.length === 0 && <p className="text-center text-sm text-muted">Your order is empty. Add a dish to start.</p>}
            {lines.map((line) => (
              <div key={line.name} title={line.name} className={`relative animate-[pop_0.5s_ease-out_both] ${lines.length > 9 ? "w-[18%]" : lines.length > 4 ? "w-[24%]" : "w-[38%]"}`}>
                <PlateArt name={line.name} className="w-full" />
                {line.quantity > 1 && (
                  <span className="absolute -top-1 -right-1 rounded-full bg-foreground px-2 text-xs font-semibold text-background">×{line.quantity}</span>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-background p-6 shadow-sm">
            {lines.length === 0 ? (
              <p className="text-sm text-muted">Your bill appears here.</p>
            ) : (
              <>
                <ul className="divide-y divide-foreground/10">
                  {lines.map((line) => (
                    <li key={line.name} className="flex items-center gap-3 py-3 text-sm">
                      <span className="flex-1">{line.name}</span>
                      <button type="button" aria-label={`Remove one ${line.name}`} onClick={() => change(line.name, -1)} className={stepper}>
                        −
                      </button>
                      <span className="w-5 text-center font-semibold">{line.quantity}</span>
                      <button type="button" aria-label={`Add one ${line.name}`} onClick={() => change(line.name, 1)} className={stepper}>
                        +
                      </button>
                      <span className="w-16 text-right font-semibold">₹{line.quantity * line.price}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 flex justify-between border-t-2 border-brand pt-4 text-xl font-semibold">
                  <span>Menu total</span>
                  <span data-testid="total">₹{total}</span>
                </p>
                <p className="mt-1 text-xs text-muted">Taxes or delivery charges, if any, are extra. Confirm with the restaurant.</p>
                <div className="mt-5 flex gap-3">
                  <a href={`sms:${number}?body=${encodeURIComponent(message)}`} className="bg-leaf-button flex-1 rounded-full py-3 text-center text-sm font-semibold">
                    Text this order
                  </a>
                  <a href={`tel:${number}`} className="flex-1 rounded-full border border-foreground/30 py-3 text-center text-sm font-semibold">
                    Call to order
                  </a>
                </div>
                <p className="mt-3 text-xs text-muted">Not ordered yet. The restaurant must confirm your call or text.</p>
              </>
            )}
          </div>
        </div>
      </section>

      <Basket count={count} total={total} flights={flights} onLanded={landed} icon={basketIcon} />
    </>
  );
}
