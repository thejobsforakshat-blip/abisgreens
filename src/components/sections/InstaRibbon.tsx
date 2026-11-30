import Image from "next/image";
import { instagram } from "@/content";

// The Instagram ribbon above the footer: tall poster cards drifting slowly across a light brand-green band,
// in a gently staggered rhythm, with the handle and a Follow button centred over them.
// It pauses under the pointer, and stands still for visitors who ask for reduced motion.
export default function InstaRibbon() {
  const cards = (copy: number) =>
    instagram.posts.map((post, i) => (
      <li
        key={`${copy}-${post.src}`}
        aria-hidden={copy > 0 || undefined}
        // Every other card sits a little lower, so the strip reads like a loose, hand-laid row of prints.
        className={`group/card relative w-[clamp(9.5rem,16vw,14.5rem)] shrink-0 ${i % 2 ? "translate-y-6" : "-translate-y-2"}`}
      >
        <a
          href={instagram.url}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={copy > 0 ? -1 : undefined}
          aria-label={copy > 0 ? undefined : `${post.alt}, on Instagram`}
          className="relative block aspect-[4/5] overflow-hidden rounded-[1.4rem] bg-white shadow-[0_22px_40px_-24px_rgb(35_36_35/0.55)] ring-1 ring-foreground/5 transition-[translate,box-shadow] duration-500 ease-out hover:-translate-y-2 hover:shadow-[0_30px_50px_-22px_rgb(61_122_22/0.55)]"
        >
          <Image
            src={post.src}
            alt={copy > 0 ? "" : post.alt}
            fill
            sizes="(min-width: 1024px) 16vw, 9.5rem"
            className={`object-cover transition-transform duration-700 ease-out group-hover/card:scale-[1.04] ${post.focus === "top" ? "object-top" : "object-center"}`}
          />
          {/* On hover: a soft green wash with the Instagram mark */}
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-[linear-gradient(180deg,transparent_40%,rgb(61_122_22/0.55))] opacity-0 transition-opacity duration-500 group-hover/card:opacity-100">
            <span className="mt-auto mb-4 flex items-center gap-1.5 text-xs font-semibold tracking-[0.18em] text-white uppercase">
              <InstagramIcon className="h-4 w-4" /> View
            </span>
          </span>
        </a>
      </li>
    ));

  return (
    <section aria-label={`Instagram, @${instagram.handle}`} className="group/ribbon relative overflow-hidden bg-surface pt-14 pb-20 sm:pt-16 sm:pb-24">
      {/* A soft leaf glow behind the centre of the strip */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_70%_at_50%_55%,rgb(177_226_140/0.45),transparent_70%)]" />

      <ul className="relative flex w-max gap-4 animate-[ribbon_80s_linear_infinite] group-hover/ribbon:[animation-play-state:paused] sm:gap-6 motion-reduce:animate-none">
        {cards(0)}
        {cards(1)}
      </ul>

      {/* The strip melts into the background at both sides */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[14vw] bg-[linear-gradient(90deg,var(--color-surface),transparent)]" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-[14vw] bg-[linear-gradient(270deg,var(--color-surface),transparent)]" />

      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-white/85 py-2 pr-2 pl-4 text-foreground shadow-[0_20px_45px_-20px_rgb(35_36_35/0.55)] ring-1 ring-foreground/10 backdrop-blur-md sm:gap-4 sm:pl-5">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[linear-gradient(135deg,#64bc1f,#3d7a16)] text-white">
            <InstagramIcon className="h-4 w-4" />
          </span>
          <span className="font-display text-base sm:text-lg">@{instagram.handle}</span>
          <a
            href={instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center rounded-full bg-foreground px-4 text-xs font-semibold tracking-[0.15em] text-white uppercase transition-colors hover:bg-brand-deep sm:px-5"
          >
            Follow
          </a>
        </div>
      </div>
    </section>
  );
}

function InstagramIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
