import Image from "next/image";
import { instagram } from "@/content";

// A full-width, slowly drifting strip of square Instagram posts, with the handle and a Follow button centred over it.
// It pauses under the pointer, and stands still for visitors who ask for reduced motion.
export default function InstaRibbon() {
  const tiles = (copy: number) =>
    instagram.posts.map((post, i) => (
      <li key={`${copy}-${post.src}`} className="relative aspect-square w-[clamp(8.5rem,17vw,15rem)] shrink-0 overflow-hidden" aria-hidden={copy > 0 || undefined}>
        <Image
          src={post.src}
          alt={copy > 0 ? "" : post.alt}
          fill
          sizes="(min-width: 1024px) 17vw, 8.5rem"
          className="object-cover transition-transform duration-700 ease-out group-hover/ribbon:scale-[1.02]"
          loading={i < 3 && copy === 0 ? "eager" : "lazy"}
        />
        {/* A soft, even grade so posts from different sources sit together */}
        <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgb(0_0_0/0.18))]" />
      </li>
    ));

  return (
    <section aria-label={`Instagram, @${instagram.handle}`} className="group/ribbon relative overflow-hidden bg-[#1c1d1c] py-1">
      <ul className="flex w-max gap-1 animate-[ribbon_70s_linear_infinite] group-hover/ribbon:[animation-play-state:paused] motion-reduce:animate-none">
        {tiles(0)}
        {tiles(1)}
      </ul>

      {/* Cinematic edges: the strip fades into the dark at both sides */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[12vw] bg-[linear-gradient(90deg,#1c1d1c,transparent)]" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-[12vw] bg-[linear-gradient(270deg,#1c1d1c,transparent)]" />

      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-black/45 py-2 pr-2 pl-4 text-white shadow-2xl ring-1 ring-white/15 backdrop-blur-md sm:gap-4 sm:pl-5">
          <InstagramIcon />
          <span className="text-sm font-medium tracking-wide sm:text-base">@{instagram.handle}</span>
          <a
            href={instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-leaf-button inline-flex min-h-10 items-center rounded-full px-4 text-xs font-semibold tracking-[0.15em] text-foreground uppercase transition-transform hover:-translate-y-0.5 sm:px-5"
          >
            Follow
          </a>
        </div>
      </div>
    </section>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
