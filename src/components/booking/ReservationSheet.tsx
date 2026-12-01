"use client";

import { useEffect, useRef, useState } from "react";
import { restaurant } from "@/content";
import Field from "../ui/Field";
import { tables, type Table } from "./tables";

// 16px on phones (smaller makes iPhones zoom in when a field is tapped), 14px from tablets up.
const input = "min-h-11 w-full rounded-lg border border-foreground/20 bg-background px-3 py-2 text-base text-foreground sm:text-sm";

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// Nothing is sent from this page. It prepares a request that the guest confirms by phone or text.
export default function ReservationSheet({ table, onPick }: { table: Table | undefined; onPick: (id: number) => void }) {
  const [summary, setSummary] = useState<{ tableId: number; text: string } | null>(null);
  const ready = summary && summary.tableId === table?.id;
  const result = useRef<HTMLDivElement>(null);

  // Once prepared, bring the request (with its Call and Text buttons) into view and give it focus.
  useEffect(() => {
    if (!summary) return;
    result.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    result.current?.focus({ preventScroll: true });
  }, [summary]);
  const number = `+91${restaurant.phones[0]}`;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!table) return;
    const data = new FormData(event.currentTarget);
    const text = `Table request at ${restaurant.name}: table ${table.id} (${table.area}), ${data.get("guests")} guest(s), ${data.get("date")} at ${data.get("time")}. Name: ${data.get("name")}, phone: ${data.get("phone")}.`;
    setSummary({ tableId: table.id, text });
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-semibold">Choose a table</h2>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {tables.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={table?.id === option.id}
              aria-label={`Table ${option.id}, ${option.area}, ${option.seats} seats`}
              onClick={() => onPick(option.id)}
              className="rounded-lg border border-foreground/20 py-1.5 text-sm font-semibold aria-pressed:border-brand aria-pressed:bg-brand"
            >
              {option.id}
              <span className="block text-xs font-normal">{option.seats} seats</span>
            </button>
          ))}
        </div>
      </div>

      {!table && <p className="text-sm text-muted">Tap a table in the garden, or pick a number above.</p>}

      {table && (
        // The key resets the guest limit when a different table is chosen.
        <form key={table.id} onSubmit={submit} onChange={() => setSummary(null)} className="space-y-3">
          <p className="font-display text-xl">
            Table {table.id} · {table.area} · up to {table.seats}
          </p>
          <Field label="Your name">
            <input name="name" required autoComplete="name" className={input} />
          </Field>
          <Field label="Mobile number" hint="10 digits">
            <input name="phone" type="tel" required pattern="[0-9]{10}" title="10-digit mobile number" inputMode="numeric" autoComplete="tel-national" className={input} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date">
              <input name="date" type="date" required min={today()} className={input} />
            </Field>
            <Field label="Time">
              <input name="time" type="time" required className={input} />
            </Field>
          </div>
          <Field label="Guests" hint={`1 to ${table.seats}`}>
            <input name="guests" type="number" required min={1} max={table.seats} inputMode="numeric" className={input} />
          </Field>
          <button type="submit" className="bg-leaf-button w-full rounded-full py-2.5 text-sm font-semibold">
            Prepare my request
          </button>
        </form>
      )}

      {ready && (
        <div ref={result} tabIndex={-1} role="status" className="scroll-mb-4 rounded-xl bg-surface p-4 text-sm outline-none">
          <p className="font-semibold">Not booked yet</p>
          <p className="mt-1 text-muted">Call or text the restaurant to confirm this request.</p>
          <p className="mt-2">{summary.text}</p>
          <div className="mt-3 flex gap-2">
            <a href={`tel:${number}`} className="flex-1 rounded-full bg-foreground py-2 text-center font-semibold text-background">
              Call
            </a>
            <a
              href={`sms:${number}?body=${encodeURIComponent(summary.text)}`}
              className="flex-1 rounded-full border border-foreground/30 py-2 text-center font-semibold"
            >
              Text it
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
