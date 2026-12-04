"use client";

// The home page opening: one pinned section that scroll plays like a film, all of it real footage.
//   01 The tagline and the enquiry cards beside the chef. Scrolling plays his pan flip: the white sauce spaghetti flies up.
//   02 The flying spaghetti becomes the floating spaghetti tower, its ingredients drifting round it and labelled,
//      beside "Welcome", as a cream panel wipes up over the chef.
//   03 Scrolling on drops the tower and its ingredients into a white bowl: "What we do", "Your table is waiting" and the
//      reservation button.
// Words come from src/content.ts. The footage (public/videos, public/story) is cropped and graded to one warm cream look.
// The pan flip and the fall are frame sequences drawn to a canvas, so scroll scrubs them frame by frame both ways.
// Scroll drives four numbers (intro, explode, labels, assemble); `render` reads them every frame and moves the footage.
import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { journeys, restaurant, services, story } from "@/content";
import Enquiries from "../sections/Enquiries";
import { introDelay } from "../motion/intro";
import { usePrefersReducedMotion } from "../motion/usePrefersReducedMotion";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

// How far the section stays pinned, as a share of the screen height, and where scene 2 sits in it (for the nav links).
const PIN = 3.6;
const WELCOME_AT = 0.5;
const SERVED_AT = 0.92; // where the last scene ("What we do") is fully on screen

const eyebrow = "text-xs font-semibold uppercase tracking-[0.3em]";

type StoryProgress = { intro: number; explode: number; labels: number; assemble: number };
type Box = { x: number; y: number; w: number; h: number };

// Points in the footage, as shares of each clip's frame.
const PASTA = { x: 0.5, y: 0.37, h: 0.59 }; // the spaghetti tower rising out of the pan in the last toss frame (centre, height)
const TOWER_SHAPE = { y: 0.43, h: 0.7 }; // the same tower in the floating-tower frames (centre, height)
const TOWER_BOWL = { x: 0.479, y: 0.862, w: 0.75 }; // the white bowl under the tower (tower video)
const FALL_BOWL = { x: 0.5, y: 0.7, w: 0.92 }; // the same bowl in the first frame of the fall

// Scroll-scrubbed footage: numbered webp frames in public/story/<name> (phones: <name>-sm).
// The chef's toss at 24 fps: chicken flies up, dissolves into spaghetti at the top, the spaghetti falls back into the pan
// (its rise played backwards) and is tossed up again (forwards), ending as a tower above the pan.
const TOSS = { name: "toss", count: 64 };
const FALL = { name: "fall", count: 63 }; // the tower falling into the bowl, at 16 fps
// The floating tower, cut out of its studio backdrop (see-through webp) so it sits on any background; 12 fps,
// played forwards then backwards on a loop.
const TOWER = { name: "tower", count: 47, fps: 12 };

// Draws one frame sequence to a canvas at any position between frames (blending the two nearest), loading frames on demand.
class FrameSequence {
  private frames: HTMLImageElement[] = [];
  private ready: boolean[] = [];
  private drawn = -1;
  private dirty = true;
  constructor(private spec: { name: string; count: number }) {}
  load() {
    if (this.frames.length) return;
    const folder = window.matchMedia("(max-width: 1023px)").matches ? `${this.spec.name}-sm` : this.spec.name;
    for (let i = 0; i < this.spec.count; i++) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        this.ready[i] = true;
        this.dirty = true;
      };
      img.src = `/story/${folder}/${String(i).padStart(2, "0")}.webp`;
      this.frames.push(img);
    }
  }
  // The nearest loaded frame to i, looking backwards first (so a scrub never shows a frame from the future).
  private nearest(i: number) {
    for (let d = 0; d < this.spec.count; d++) {
      if (this.ready[i - d]) return this.frames[i - d];
      if (this.ready[i + d]) return this.frames[i + d];
    }
    return null;
  }
  // smooth: blend the two nearest frames (for scroll scrubbing); off for timed playback of see-through frames.
  draw(canvas: HTMLCanvasElement | null, share: number, smooth = true) {
    if (!canvas || !this.frames.length) return;
    const position = clamp01(share) * (this.spec.count - 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * dpr);
    const height = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      this.dirty = true;
    }
    if (!this.dirty && Math.abs(position - this.drawn) < 0.01) return;
    const ctx = canvas.getContext("2d");
    const first = this.nearest(Math.floor(position));
    if (!ctx || !first || !width) return;
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(first, 0, 0, width, height);
    const blend = smooth ? position - Math.floor(position) : 0;
    const next = this.ready[Math.ceil(position)] ? this.frames[Math.ceil(position)] : null;
    if (blend > 0.02 && next) {
      ctx.globalAlpha = blend;
      ctx.drawImage(next, 0, 0, width, height);
    }
    this.drawn = position;
    this.dirty = false;
  }
}

// Where each label in content.story.ingredients points in the tower clip (same order), which side its name sits on,
// and the height of the name (spread out so names never stack).
const LABEL_SPOTS: { x: number; y: number; side: "left" | "right"; at: number }[] = [
  { x: 0.6, y: 0.62, side: "right", at: 0.75 }, // spaghetti
  { x: 0.47, y: 0.33, side: "right", at: 0.4 }, // creamy white sauce
  { x: 0.2, y: 0.3, side: "left", at: 0.22 }, // cherry tomato
  { x: 0.75, y: 0.3, side: "right", at: 0.19 }, // basil
  { x: 0.83, y: 0.5, side: "right", at: 0.58 }, // mushroom
  { x: 0.15, y: 0.51, side: "left", at: 0.64 }, // parmesan
  { x: 0.36, y: 0.56, side: "left", at: 0.42 }, // herbs and pepper flecks
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

// Each clip fades out at its edges into the backdrop.
const feather = (mask: string): React.CSSProperties => ({ maskImage: mask, WebkitMaskImage: mask, maskComposite: "intersect", WebkitMaskComposite: "source-in" });
const SOFT_EDGES = feather("linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(to bottom, transparent, #000 9%, #000 93%, transparent)");

// One "What we do" card.
function ServiceCard({ service, fade }: { service: (typeof services)[number]; fade: Record<string, string> }) {
  return (
    <li {...fade} className="relative overflow-hidden rounded-xl bg-white px-2.5 pt-2.5 pb-2 text-left shadow-sm sm:px-3 sm:pt-3.5 sm:pb-3 lg:shadow-[0_14px_30px_-20px_rgb(35_36_35/0.5)]">
      <span aria-hidden="true" className="bg-leaf absolute inset-x-0 top-0 h-1" />
      <h3 className="font-display text-sm min-[360px]:text-base lg:text-lg">{service.title}</h3>
      <p className="mt-0.5 hidden text-xs leading-5 text-muted sm:block">{service.text}</p>
    </li>
  );
}

// "Welcome". Shown beside the spiral, or as a plain section (with the services) when motion is reduced.
function Welcome({ animated }: { animated: boolean }) {
  const fade = animated ? { "data-fade": "ballet" } : {};
  return (
    <div className="max-w-md">
      <p {...fade} className={`${eyebrow} text-brand-deep`}>
        {story.welcome.eyebrow}
      </p>
      <h2 {...(animated ? { "data-split": "ballet" } : {})} className="mt-3 font-display text-[clamp(1.75rem,3.3vw,3.1rem)] leading-[1.08]">
        {story.welcome.title}
      </h2>
      <p {...fade} className="mt-3 text-[13px] leading-5 text-muted min-[360px]:text-sm min-[360px]:leading-6 lg:mt-4 lg:text-base lg:leading-7 max-lg:[@media(max-height:740px)]:line-clamp-3">
        {restaurant.about}
      </p>
      {!animated && (
        <>
          <p className={`${eyebrow} mt-6 text-brand-deep`}>{story.welcome.servicesTitle}</p>
          <ul className="mt-2 grid grid-cols-2 gap-1.5 lg:mt-3 lg:gap-2">
            {services.map((service) => (
              <ServiceCard key={service.title} service={service} fade={{}} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default function TasteStory() {
  const root = useRef<HTMLElement>(null);
  const progress = useRef<StoryProgress>({ intro: 0, explode: 0, labels: 0, assemble: 0 });
  const tossWords = useRef<HTMLDivElement>(null);
  const welcomeWords = useRef<HTMLDivElement>(null);
  const servedWords = useRef<HTMLUListElement>(null);
  const servedFoot = useRef<HTMLDivElement>(null);
  const chefFrame = useRef<HTMLDivElement>(null);
  const chefVideo = useRef<HTMLVideoElement>(null);
  const tossCanvas = useRef<HTMLCanvasElement>(null);
  const tower = useRef<HTMLDivElement>(null);
  const towerCanvas = useRef<HTMLCanvasElement>(null);
  const fall = useRef<HTMLDivElement>(null);
  const fallCanvas = useRef<HTMLCanvasElement>(null);
  const labelParts = useRef<{ line: SVGLineElement | null; dot: HTMLSpanElement | null; name: HTMLDivElement | null }[]>(
    story.ingredients.map(() => ({ line: null, dot: null, name: null })),
  );
  // Layout positions (px from the section's top left), unaffected by the scroll animation.
  const layout = useRef<{ chef: Box; tower: Box; fall: Box }>({ chef: { x: 0, y: 0, w: 0, h: 0 }, tower: { x: 0, y: 0, w: 0, h: 0 }, fall: { x: 0, y: 0, w: 0, h: 0 } });
  const visible = useRef(true);
  const reduced = usePrefersReducedMotion();

  // Measure where the words end and where the clips sit whenever the size changes. The scene 2 and 3 clips fit in the
  // space the words leave (CSS variables), so those are set first.
  useEffect(() => {
    const measure = () => {
      const offset = (element: HTMLElement | null): Box => {
        let x = 0;
        let y = 0;
        for (let node: HTMLElement | null = element; node && node !== root.current; node = node.offsetParent as HTMLElement | null) {
          x += node.offsetLeft;
          y += node.offsetTop;
        }
        return { x, y, w: element?.offsetWidth ?? 0, h: element?.offsetHeight ?? 0 };
      };
      const bottom = (element: HTMLElement | null) => {
        const box = offset(element);
        return box.y + box.h;
      };
      const style = root.current!.style;
      style.setProperty("--split", `${bottom(tossWords.current) + 20}px`);
      style.setProperty("--welcome-bottom", `${bottom(welcomeWords.current)}px`);
      style.setProperty("--served-bottom", `${bottom(servedWords.current)}px`);
      style.setProperty("--served-foot", `${offset(servedFoot.current).y}px`);
      layout.current = { chef: offset(chefFrame.current), tower: offset(tower.current), fall: offset(fall.current) };
    };
    measure();
    // Headings change height once the web fonts arrive, so measure again then.
    document.fonts?.ready.then(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting;
    });
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);

  // Every frame: place the footage from the four progress numbers, draw the labels, and play only the clips on screen.
  useEffect(() => {
    const toss = new FrameSequence(TOSS);
    const floating = new FrameSequence(TOWER);
    const falling = new FrameSequence(FALL);
    // The pan flip is needed first; the tower and the fall load once the page has settled, or as soon as anyone scrolls.
    const loadFall = () => {
      floating.load();
      falling.load();
    };
    let later = 0;
    if (!reduced) {
      toss.load();
      later = window.setTimeout(loadFall, 1500);
      window.addEventListener("scroll", loadFall, { once: true, passive: true });
    }
    const playing = new Map<HTMLVideoElement, boolean>();
    const play = (video: HTMLVideoElement | null, on: boolean) => {
      if (!video || playing.get(video) === on) return;
      playing.set(video, on);
      if (on) video.play().catch(() => playing.delete(video));
      else video.pause();
    };
    const render = () => {
      const { explode, labels, assemble } = progress.current;
      const { chef, tower: t, fall: d } = layout.current;
      const live = visible.current && !reduced;

      // 01: before scrolling the chef stands ready (a short loop); scrolling plays his toss frame by frame.
      play(chefVideo.current, live && explode <= 0);
      if (tossCanvas.current) {
        tossCanvas.current.style.opacity = `${clamp01(explode / 0.02)}`;
        if (explode > 0) toss.draw(tossCanvas.current, explode / 0.55);
      }
      // The camera eases in on the spaghetti on the last toss.
      const push = 1 + 0.1 * ease((explode - 0.3) / 0.25);
      if (chefFrame.current) {
        chefFrame.current.style.transformOrigin = `${PASTA.x * 100}% ${PASTA.y * 100}%`;
        chefFrame.current.style.transform = `scale(${push})`;
        // As the floating tower takes over from the spaghetti in his pan, the chef dissolves away (no double tower).
        chefFrame.current.style.opacity = `${1 - ease((explode - 0.53) / 0.12)}`;
      }

      // The tower: grows out of the flying spaghetti into its place, then comes down onto the bowl of the fall.
      // Transforms use a top-left origin: scale s about a point o, plus a move m, is translate(m + o(1 - s)) scale(s).
      if (tower.current) {
        let s: number;
        let mx: number;
        let my: number;
        let ox: number;
        let oy: number;
        if (assemble > 0) {
          const k = ease(assemble / 0.3);
          const target = (FALL_BOWL.w * d.w) / (TOWER_BOWL.w * t.w);
          s = 1 + (target - 1) * k;
          ox = TOWER_BOWL.x * t.w;
          oy = TOWER_BOWL.y * t.h;
          mx = (d.x + FALL_BOWL.x * d.w - (t.x + ox)) * k;
          my = (d.y + FALL_BOWL.y * d.h - (t.y + oy)) * k;
        } else {
          // It starts exactly over the spaghetti tower in the chef's pan (same size), then floats to its own place.
          const k = ease((explode - 0.5) / 0.35);
          const start = (push * PASTA.h * chef.h) / (TOWER_SHAPE.h * t.h);
          s = start + (1 - start) * k;
          ox = t.w / 2;
          oy = t.h * TOWER_SHAPE.y;
          mx = (chef.x + PASTA.x * chef.w - (t.x + ox)) * (1 - k);
          my = (chef.y + PASTA.y * chef.h - (t.y + oy)) * (1 - k);
        }
        tower.current.style.transform = `translate(${mx + ox * (1 - s)}px, ${my + oy * (1 - s)}px) scale(${s})`;
        const shown = ease((explode - 0.5) / 0.1) * (1 - ease((assemble - 0.2) / 0.12));
        tower.current.style.opacity = `${shown}`;
        // The floating loop: forwards then backwards, drifting gently (held still when motion is reduced or off screen).
        if (shown > 0.001) {
          const span = (TOWER.count - 1) / TOWER.fps;
          const t = live ? (performance.now() / 1000) % (2 * span) : 0;
          floating.draw(towerCanvas.current, (t < span ? t : 2 * span - t) / span, false);
        }
      }

      // 03: the fall, scrubbed by scroll, ending on the served bowl.
      if (fall.current) fall.current.style.opacity = `${ease((assemble - 0.16) / 0.12)}`;
      if (assemble > 0.1) falling.draw(fallCanvas.current, (assemble - 0.2) / 0.8);

      // Labels: a line grows from each ingredient out to its name, one after another.
      labelParts.current.forEach((part, j) => {
        const spot = LABEL_SPOTS[j];
        if (!part.line || !part.dot || !part.name || !spot) return;
        const shown = clamp01(labels * (1 + LABEL_SPOTS.length * 0.1) - j * 0.1);
        const end = spot.side === "left" ? -4 : 104;
        part.line.setAttribute("x2", `${spot.x * 100 + (end - spot.x * 100) * shown}`);
        part.line.setAttribute("y2", `${(spot.y + (spot.at - spot.y) * shown) * 100}`);
        part.line.style.opacity = `${shown > 0.01 ? 1 : 0}`;
        part.dot.style.opacity = `${ease(shown / 0.2)}`;
        part.name.style.opacity = `${ease((shown - 0.6) / 0.4)}`;
      });
    };
    gsap.ticker.add(render);
    return () => {
      gsap.ticker.remove(render);
      window.clearTimeout(later);
      window.removeEventListener("scroll", loadFall);
      playing.forEach((_, video) => video.pause());
    };
  }, [reduced]);

  useGSAP(
    () => {
      const p = progress.current;
      const q = gsap.utils.selector(root);

      // Reduced motion: no pin, no scrub. Scene 1 stays as it is (the chef's first frame); the welcome text follows as a
      // normal section.
      if (reduced) {
        Object.assign(p, { intro: 1, explode: 0, labels: 0, assemble: 0 });
        return;
      }

      // Each line slides up inside its own clipping mask. The masks get extra room below (taken back with a negative
      // margin, so spacing is unchanged), otherwise the tails of g, y and p would be cut off by the tight line height.
      const lines = (selector: string) => {
        const split = SplitText.create(q(selector), { type: "lines", mask: "lines" });
        for (const mask of split.masks as HTMLElement[]) {
          mask.style.paddingBottom = "0.2em";
          mask.style.marginBottom = "-0.2em";
        }
        return split.lines;
      };
      // Hidden lines sit this far below their slot, enough that none peeks through the taller mask.
      const OUT = 135;
      const tossLines = lines("[data-split=toss]");
      const balletLines = lines("[data-split=ballet]");
      const plateLines = lines("[data-split=plate]");

      // Scenes 2 and 3 start hidden in the markup (no flash before this runs); their parts are hidden one by one here.
      gsap.set(q("[data-panel=second]"), { y: 0, yPercent: 100 });
      gsap.set(q("[data-scene=ballet], [data-scene=plate]"), { autoAlpha: 1 });
      gsap.set([balletLines, plateLines], { yPercent: OUT });
      gsap.set(q("[data-fade=ballet], [data-fade=plate], [data-cta=plate]"), { autoAlpha: 0, y: 16 });

      // Scene 1 plays in once, after the loading screen.
      gsap
        .timeline({ delay: introDelay(), defaults: { ease: "expo.out" } })
        .from(q("[data-fade=toss]"), { autoAlpha: 0, y: 14, duration: 0.8, stagger: 0.08 }, 0.1)
        .from(tossLines, { yPercent: OUT, duration: 1.1, stagger: 0.1 }, 0.15)
        .to(p, { intro: 1, duration: 1.8, ease: "power3.out" }, 0.3)
        .from(q("[data-cta=toss]"), { autoAlpha: 0, y: 16, duration: 0.8, stagger: 0.08 }, 0.7);

      // Then scroll drives the rest. Positions are beats along the scroll, not seconds.
      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: `+=${PIN * 100}%`,
            pin: true,
            scrub: 1,
            anticipatePin: 1,
          },
        })
        .to({}, { duration: 1 })
        // 01: the first scroll plays the chef's toss (explode 0 → 0.55): the chicken flies up and turns into spaghetti in
        // mid-air, the spaghetti falls back and gathers in the pan, and he tosses it up again. Scene 1's words lift away.
        // 01 → 02: the tossed spaghetti becomes the floating tower (explode 0.5 → 0.85) as the cream panel wipes up.
        // (On phones the words sit above the chef, so they stay longer, until the cream panel is on its way.)
        .to(q("[data-scene=toss]"), { yPercent: -30, autoAlpha: 0, duration: 1.1, ease: "power2.in" }, window.matchMedia("(max-width: 1023px)").matches ? 1.9 : 0.45)
        .to(q("[data-panel=second]"), { yPercent: 0, duration: 2, ease: "power2.inOut" }, 2.4)
        .to(p, { explode: 1, duration: 4 }, 0.3)
        .to(q("[data-fade=ballet]"), { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.12 }, 3.4)
        .to(balletLines, { yPercent: 0, duration: 0.9, stagger: 0.12, ease: "power3.out" }, 3.5)
        .to(p, { labels: 1, duration: 1.4 }, 4.3)
        // Hold on the welcome and the labelled tower, then clear them.
        .to(p, { labels: 0, duration: 0.8 }, 6.4)
        .to(balletLines, { yPercent: -OUT, duration: 0.7, stagger: 0.06, ease: "power2.in" }, 6.6)
        .to(q("[data-fade=ballet]"), { autoAlpha: 0, duration: 0.5 }, 6.6)
        // 02 → 03: the tower comes down onto the bowl and the fall plays, frame by frame, into the served dish.
        .to(p, { assemble: 1, duration: 2.2 }, 6.9)
        .to(q("[data-fade=plate]"), { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.1 }, 8)
        .to(plateLines, { yPercent: 0, duration: 0.9, stagger: 0.12, ease: "power3.out" }, 8.1)
        .to(q("[data-cta=plate]"), { autoAlpha: 1, y: 0, duration: 0.6 }, 9.1)
        .to({}, { duration: 1 }, 9.7);

      // The light panel rises like poured cream: its top edge is a liquid wave that swells mid-way and settles flat.
      const panel = q("[data-panel=second]")[0] as HTMLElement;
      const edge = root.current!.querySelector<SVGPathElement>("[data-liquid-edge]")!;
      const wave = () => {
        const travel = 1 - (gsap.getProperty(panel, "yPercent") as number) / 100;
        const swell = Math.sin(Math.min(1, Math.max(0, travel)) * Math.PI) * 46;
        const t = gsap.ticker.time;
        let d = "M0,80";
        for (let x = 0; x <= 100; x += 4) {
          const ripple = Math.sin(x * 0.11 + t * 1.6) * 0.5 + Math.sin(x * 0.27 - t * 2.3) * 0.3 + Math.sin(x * 0.05 + t * 0.7) * 0.2;
          d += ` L${x},${(80 - swell * (0.55 + 0.45 * ripple)).toFixed(2)}`;
        }
        edge.setAttribute("d", `${d} L100,80 Z`);
      };
      gsap.ticker.add(wave);
      return () => gsap.ticker.remove(wave);
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );

  return (
    <div className="relative">
      {/* Targets for the "About" and "Services" links: the scroll position where scene 2 is on screen. */}
      {!reduced && (
        <>
          <span id="about" aria-hidden="true" className="pointer-events-none absolute left-0 h-px w-px" style={{ top: `calc(${WELCOME_AT * PIN * 100}svh + 112px)` }} />
          <span id="services" aria-hidden="true" className="pointer-events-none absolute left-0 h-px w-px" style={{ top: `calc(${SERVED_AT * PIN * 100}svh + 112px)` }} />
        </>
      )}

      <section ref={root} id="top" aria-label={restaurant.name} className="relative h-svh min-h-[36rem] overflow-hidden bg-white">
        {/* Scene 1 background: white behind the words; the chef footage beside them on a cream backdrop matched to the clip,
            its edges feathered into it. Wide screens: the cream fades in from white beside the words; phones split
            top / bottom where the words end (--split). */}
        <div data-panel="first" aria-hidden="true" className="absolute inset-0 bg-white">
          <div className="absolute inset-x-0 top-(--split,60%) bottom-0 flex items-center justify-end overflow-hidden bg-[radial-gradient(85%_70%_at_62%_45%,#ece7dc_0%,#e4dfd3_55%,#d6d0c3_100%)] [container-type:size] lg:inset-y-0 lg:top-0 lg:left-[38%] lg:[mask-image:linear-gradient(to_right,transparent,#000_16%)]">
            <div
              ref={chefFrame}
              className="relative mr-[-4cqw] aspect-[1100/720] w-[min(118cqw,180cqh)] shrink-0 overflow-hidden will-change-transform lg:mt-[10cqh] lg:mr-0 lg:w-[min(100cqw,158cqh)]"
              style={feather("linear-gradient(to right, transparent, #000 16%, #000 94%, transparent), linear-gradient(to bottom, transparent, #000 10%, #000 80%, transparent)")}
            >
              <video ref={chefVideo} className="h-full w-full object-cover" poster="/videos/chef-idle.webp" muted loop playsInline preload="auto" disablePictureInPicture>
                <source src="/videos/chef-idle-sm.mp4" type="video/mp4" media="(max-width: 1023px)" />
                <source src="/videos/chef-idle.mp4" type="video/mp4" />
              </video>
              {/* The pan flip, scrubbed by scroll */}
              <canvas ref={tossCanvas} className="absolute inset-0 h-full w-full opacity-0" />
            </div>
          </div>
        </div>
        {/* Scenes 2 and 3 background: the same warm cream studio as the footage */}
        <div data-panel="second" aria-hidden="true" className="absolute inset-0 translate-y-full bg-[#ebe6da] bg-[radial-gradient(70%_60%_at_60%_45%,#f1ede3_0%,#ebe6da_55%,#ddd7c9_100%)]">
          {/* The liquid top edge; its shape is redrawn every frame while the panel moves */}
          <svg viewBox="0 0 100 80" preserveAspectRatio="none" className="absolute inset-x-0 bottom-full h-20 w-full text-[#ebe6da]">
            <path data-liquid-edge d="M0,80 L100,80 Z" fill="currentColor" />
          </svg>
        </div>

        {/* Scenes 2 and 3 footage, between the backgrounds and the words. Never takes the pointer, so scrolling always works. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
          {/* 02 The spaghetti tower: right of the welcome on wide screens, below it on phones */}
          <div className="absolute inset-x-0 top-[calc(var(--welcome-bottom,60%)+12px)] bottom-[3svh] flex items-center justify-center [container-type:size] lg:top-24 lg:right-[5%] lg:bottom-[2svh] lg:left-[38%]">
            <div ref={tower} className="relative aspect-[760/836] w-[min(56cqw,calc(100cqh*0.909))] shrink-0 origin-top-left opacity-0 will-change-transform lg:w-[min(62cqw,calc(100cqh*0.909))]">
              {/* See-through frames: only the pasta and ingredients, no backdrop */}
              <canvas ref={towerCanvas} className="h-full w-full" />
              {/* Ingredient labels: a dot on the ingredient, a line out to its name beside the clip */}
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible text-brand-deep">
                {LABEL_SPOTS.map((spot, i) => (
                  <line
                    key={i}
                    ref={(line) => {
                      labelParts.current[i].line = line;
                    }}
                    x1={spot.x * 100}
                    y1={spot.y * 100}
                    x2={spot.x * 100}
                    y2={spot.y * 100}
                    stroke="currentColor"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                    style={{ opacity: 0 }}
                  />
                ))}
              </svg>
              {LABEL_SPOTS.map((spot, i) => (
                <span
                  key={i}
                  ref={(dot) => {
                    labelParts.current[i].dot = dot;
                  }}
                  className="absolute size-[5px] -translate-1/2 rounded-full bg-brand-deep ring-2 ring-white/70"
                  style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%`, opacity: 0 }}
                />
              ))}
              {story.ingredients.map((name, i) => {
                const spot = LABEL_SPOTS[i];
                if (!spot) return null;
                return (
                  <div
                    key={name}
                    ref={(box) => {
                      labelParts.current[i].name = box;
                    }}
                    className={`absolute max-w-[20vw] -translate-y-full pb-1 font-display text-[11px] leading-tight text-foreground italic min-[400px]:text-xs sm:max-w-none sm:text-base sm:whitespace-nowrap ${spot.side === "left" ? "-translate-x-full text-right" : "text-left"}`}
                    style={{ left: `${spot.side === "left" ? -4 : 104}%`, top: `${spot.at * 100}%`, opacity: 0 }}
                  >
                    {name}
                  </div>
                );
              })}
            </div>
          </div>
          {/* 03 The fall into the bowl, in the space between "What we do" and "Your table is waiting" */}
          <div className="absolute inset-x-0 top-[calc(var(--served-bottom,40%)+10px)] flex h-[calc(var(--served-foot,80%)-var(--served-bottom,40%)-20px)] items-center justify-center [container-type:size]">
            <div ref={fall} className="aspect-[1228/1080] w-[min(92cqw,calc(100cqh*1.137))] shrink-0 opacity-0 lg:w-[min(50cqw,calc(100cqh*1.137))]" style={SOFT_EDGES}>
              <canvas ref={fallCanvas} className="h-full w-full" />
            </div>
          </div>
        </div>
        <p className="sr-only">
          {story.dish}: {story.ingredients.join(", ")}.
        </p>

        {/* 01 The welcome: the words on white (left, or top on phones) */}
        <div
          data-scene="toss"
          className="absolute inset-0 z-20 flex px-4 pt-[max(6.75rem,15svh)] pb-14 text-foreground max-lg:items-start max-lg:justify-center min-[360px]:px-6 sm:px-12 lg:w-1/2 lg:items-center lg:px-16 lg:pt-24 xl:px-20"
        >
          <div ref={tossWords} className="flex max-w-xl flex-col max-lg:items-center max-lg:text-center">
            <h1 className="font-display leading-[1.08]">
              <span data-split="toss" className="block text-[clamp(1.9rem,min(10vw,5.4svh),2.8rem)] font-semibold lg:text-[clamp(2.6rem,4.6vw,4.6rem)]">
                ABIS <span className="text-leaf">Greens</span>
              </span>
              <span data-split="toss" className="mt-1 block text-[clamp(1.05rem,min(5vw,2.9svh),1.4rem)] text-foreground/80 lg:mt-3 lg:text-[clamp(1.3rem,2vw,1.9rem)]">
                <span className="sr-only">– </span>Banquet | Fine Dining | Cafe and Catering
              </span>
            </h1>
            <p data-fade="toss" className="mt-3 max-w-md text-sm leading-6 text-muted lg:mt-5 lg:text-base lg:leading-7">
              {restaurant.tagline}
            </p>
            <div data-cta="toss" className="mt-[min(1.5rem,2.6svh)] w-full max-w-md lg:mt-9">
              <p className={`${eyebrow} text-brand-deep`}>Hosting an event?</p>
              <div className="mt-3">
                <Enquiries variant="cards" />
              </div>
            </div>
          </div>
        </div>

        {/* 02 Welcome, beside the spiral */}
        <div data-scene="ballet" className="invisible pointer-events-none absolute inset-0 z-20 px-4 pt-[max(6.5rem,14svh)] text-foreground min-[360px]:px-6 sm:px-12 lg:px-20 lg:pt-28">
          <p data-fade="ballet" className={`${eyebrow} absolute top-28 left-[64%] hidden -translate-x-1/2 text-brand-deep lg:block`}>
            {story.ballet.eyebrow}
          </p>
          <div ref={welcomeWords} className="lg:w-[38vw] lg:max-w-lg">
            <Welcome animated />
          </div>
        </div>

        {/* 03 Served, top to bottom: "What we do" and the four services, the bowl (3D, fitted in between),
            then "Your table is waiting" right above the reservation button. */}
        {/* Click-through layer: it covers scene 1 while transparent, so only its own button takes clicks. */}
        <div data-scene="plate" className="invisible pointer-events-none absolute inset-0 z-20 flex flex-col items-center px-4 pt-[max(6.5rem,14svh)] pb-[max(1.5rem,4svh)] text-center text-foreground min-[360px]:px-6 lg:pt-28">
          <p data-fade="plate" className={`${eyebrow} text-brand-deep`}>
            {story.welcome.servicesTitle}
          </p>
          <ul ref={servedWords} aria-label={story.welcome.servicesTitle} className="mt-3 grid w-full max-w-md grid-cols-2 gap-1.5 sm:gap-2 lg:mt-4 lg:max-w-5xl lg:grid-cols-4 lg:gap-4">
            {services.map((service) => (
              <ServiceCard key={service.title} service={service} fade={{ "data-fade": "plate" }} />
            ))}
          </ul>
          <div ref={servedFoot} className="mt-auto flex flex-col items-center">
            <h2 data-split="plate" className="font-display text-[clamp(1.8rem,min(8vw,4.6svh),3.6rem)] leading-[1.05]">
              {story.plate.title}
            </h2>
            <Link data-cta="plate" href={journeys.reserve.href} className="bg-leaf-button pointer-events-auto mt-4 rounded-full px-8 py-3 text-sm font-semibold shadow-lg transition-transform hover:-translate-y-0.5 lg:mt-5">
              {story.plate.cta}
            </Link>
          </div>
        </div>
      </section>

      {reduced && (
        <section id="about" className="bg-surface px-6 py-20">
          <div id="services" className="mx-auto flex max-w-6xl">
            <Welcome animated={false} />
          </div>
        </section>
      )}
    </div>
  );
}
