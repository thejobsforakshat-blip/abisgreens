"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { enquiries, restaurant } from "@/content";
import Field from "../ui/Field";

type Kind = keyof typeof enquiries;

// 16px on phones (smaller makes iPhones zoom in when a field is tapped), 14px from tablets up.
const input = "min-h-11 w-full rounded-lg border border-foreground/20 bg-background px-3 py-2 text-base text-foreground sm:text-sm";

// "2027-02-14" becomes "14 Feb 2027", for the message the guest sends.
function readableDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// The banquet and outdoor catering calls to action. Each opens an enquiry form.
// Nothing is sent from the site: the form prepares a text or call to the restaurant.
// "cards" is the large version used on the home page; "pills" is a compact row.
export default function Enquiries({ variant = "pills" }: { variant?: "cards" | "pills" }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const close = useCallback(() => setKind(null), []);

  if (variant === "cards") {
    return (
      <>
        <div className="grid grid-cols-2 gap-3 text-left sm:gap-4">
          {(Object.keys(enquiries) as Kind[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setKind(key)}
              aria-label={enquiries[key].button}
              // Short phones get a compact card: icon beside the words, so the dish below keeps its room.
              className="group relative flex flex-col items-start overflow-hidden rounded-2xl border border-foreground/10 bg-white p-3 text-left text-foreground shadow-[0_10px_30px_-18px_rgb(35_36_35/0.45)] transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-1 hover:border-brand hover:shadow-[0_18px_40px_-20px_rgb(61_122_22/0.55)] min-[360px]:p-4 sm:p-5 max-lg:[@media(max-height:740px)]:flex-row max-lg:[@media(max-height:740px)]:items-center max-lg:[@media(max-height:740px)]:gap-2.5 max-lg:[@media(max-height:740px)]:p-2.5"
            >
              <span aria-hidden="true" className="bg-leaf absolute inset-x-0 top-0 h-1 origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100" />
              <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-foreground transition-transform duration-300 group-hover:rotate-12 sm:h-10 sm:w-10 max-lg:[@media(max-height:740px)]:h-8 max-lg:[@media(max-height:740px)]:w-8">
                {key === "banquet" ? <HallIcon /> : <CateringIcon />}
              </span>
              <span className="flex flex-col">
                <span className="mt-2 font-display text-base leading-tight min-[360px]:text-lg sm:mt-3 sm:text-xl max-lg:[@media(max-height:740px)]:mt-0 max-lg:[@media(max-height:740px)]:text-sm">{enquiries[key].name}</span>
                <span className="mt-1 hidden text-xs leading-5 text-muted sm:block max-lg:[@media(max-height:740px)]:hidden">{enquiries[key].pitch}</span>
                <span className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.16em] text-brand-deep uppercase min-[360px]:text-xs sm:mt-3 max-lg:[@media(max-height:740px)]:mt-0.5 max-lg:[@media(max-height:740px)]:text-xs">
                  Enquire now <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
                </span>
              </span>
            </button>
          ))}
        </div>
        {kind && <EnquiryDialog kind={kind} onClose={close} />}
      </>
    );
  }

  return (
    <>
      <div className="flex flex-wrap justify-center gap-3 lg:justify-start">
        {(Object.keys(enquiries) as Kind[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setKind(key)}
            className="group flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 py-2 pr-5 pl-2 text-sm font-semibold backdrop-blur-md transition-colors hover:border-brand hover:bg-white/15"
          >
            <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-brand/90 text-foreground transition-transform group-hover:rotate-12">
              {key === "banquet" ? <HallIcon /> : <CateringIcon />}
            </span>
            {enquiries[key].button}
          </button>
        ))}
      </div>
      {kind && <EnquiryDialog kind={kind} onClose={close} />}
    </>
  );
}

function EnquiryDialog({ kind, onClose }: { kind: Kind; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const result = useRef<HTMLDivElement>(null);
  const details = enquiries[kind];

  // Once prepared, bring the result (with its Text and Call buttons) into view and give it focus.
  useEffect(() => {
    if (!summary) return;
    result.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    result.current?.focus({ preventScroll: true });
  }, [summary]);
  const number = `+91${restaurant.phones[0]}`;

  useEffect(() => {
    const element = dialog.current!;
    if (!element.open) element.showModal();
    // Escape: close straight away rather than waiting for the browser's later "close" event.
    const cancel = (event: Event) => {
      event.preventDefault();
      onClose();
    };
    element.addEventListener("cancel", cancel);
    element.addEventListener("close", onClose);
    return () => {
      element.removeEventListener("cancel", cancel);
      element.removeEventListener("close", onClose);
    };
  }, [onClose]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const venue = data.get("venue") ? `, at ${data.get("venue")}` : "";
    const notes = data.get("notes") ? ` Notes: ${data.get("notes")}.` : "";
    setSummary(
      `${details.title} for ${restaurant.name}: ${data.get("occasion")}, ${data.get("guests")} guests on ${readableDate(String(data.get("date")))}${venue}. Name: ${data.get("name")}, phone: ${data.get("phone")}.${notes}`,
    );
  }

  // Rendered into <body> so the form is not tinted by the section around it.
  // Phones: a sheet that slides up from the bottom, full width, with the title and close button pinned at the top.
  // Wider screens: a centred card.
  return createPortal(
    <dialog
      ref={dialog}
      onClick={(event) => event.target === dialog.current && onClose()}
      aria-labelledby="enquiry-title"
      data-lenis-prevent
      className="mx-0 mt-auto mb-0 w-full max-w-none animate-[sheet-up_0.35s_cubic-bezier(0.2,0.9,0.2,1)] overflow-hidden rounded-t-3xl bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm sm:m-auto sm:w-[min(92vw,30rem)] sm:animate-[pop_0.3s_ease-out] sm:rounded-3xl motion-reduce:animate-none"
    >
      <div className="flex max-h-[92svh] flex-col sm:max-h-[88svh]">
        <header className="shrink-0 border-b border-foreground/10 px-5 pt-3 pb-4 sm:px-6 sm:pt-6">
          <span aria-hidden="true" className="mx-auto mb-3 block h-1.5 w-10 rounded-full bg-foreground/15 sm:hidden" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.3em] text-brand-deep uppercase">Enquiry</p>
              {/* Focus starts here, so screen readers announce the form and phones do not pop the keyboard up at once. */}
              <h2 id="enquiry-title" tabIndex={-1} autoFocus className="mt-1 font-display text-2xl outline-none sm:text-3xl">
                {details.title}
              </h2>
            </div>
            <button type="button" aria-label="Close" onClick={onClose} className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-2xl hover:bg-surface">
              ×
            </button>
          </div>
          <p className="mt-1 text-sm text-muted">{details.intro}</p>
        </header>

        <div className="overflow-y-auto overscroll-contain px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-6">
          <form onSubmit={submit} onChange={() => setSummary(null)} className="space-y-3">
            <Field label="Your name">
              <input name="name" required autoComplete="name" className={input} />
            </Field>
            <Field label="Mobile number" hint="10 digits">
              <input name="phone" type="tel" required pattern="[0-9]{10}" title="10-digit mobile number" inputMode="numeric" autoComplete="tel-national" className={input} />
            </Field>
            <Field label="Occasion">
              <select name="occasion" required className={input} defaultValue="">
                <option value="" disabled>
                  Choose one
                </option>
                {details.occasions.map((occasion) => (
                  <option key={occasion}>{occasion}</option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date">
                <input name="date" type="date" required min={today()} className={input} />
              </Field>
              <Field label="Guests" hint="about">
                <input name="guests" type="number" required min={10} max={2000} inputMode="numeric" className={input} />
              </Field>
            </div>
            {kind === "catering" && (
              <Field label="Event location">
                <input name="venue" required autoComplete="address-level2" placeholder="Area or venue, city" className={input} />
              </Field>
            )}
            <Field label="Anything else" hint="optional">
              <textarea name="notes" rows={2} className={input} />
            </Field>
            <button type="submit" className="bg-leaf-button min-h-12 w-full rounded-full py-3 text-base font-semibold sm:text-sm">
              Prepare my enquiry
            </button>
          </form>

          {summary && (
            <div ref={result} tabIndex={-1} role="status" className="mt-4 scroll-mb-4 rounded-xl bg-surface p-4 text-sm outline-none">
              <p className="font-semibold">Ready to send: not sent yet</p>
              <p className="mt-1 text-muted">Text or call the restaurant to send this enquiry.</p>
              <p className="mt-2">{summary}</p>
              <div className="mt-3 flex gap-2">
                <a href={`sms:${number}?body=${encodeURIComponent(summary)}`} className="bg-leaf-button flex min-h-11 flex-1 items-center justify-center rounded-full font-semibold">
                  Text it
                </a>
                <a href={`tel:${number}`} className="flex min-h-11 flex-1 items-center justify-center rounded-full border border-foreground/30 font-semibold">
                  Call
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </dialog>,
    document.body,
  );
}

function HallIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10 12 4l9 6M5 10v9M19 10v9M9.5 10v9M14.5 10v9M3 20h18" />
    </svg>
  );
}

function CateringIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 16a8 8 0 0 1 16 0M2.5 16h19M12 6.5V8M6 19h12" />
      <circle cx="12" cy="5.5" r="1" />
    </svg>
  );
}
