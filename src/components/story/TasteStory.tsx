"use client";

// The home page opening: one pinned section that scroll plays like a film, modelled on the reference video.
//   01 On the storefront photo: the tagline, the banquet and catering enquiry cards, and a forkful twirled out of a bowl of white sauce spaghetti
//   02 A light panel wipes up: the spaghetti stretches into a labelled spiral beside "Welcome" and "What we do"
//   03 Everything settles back into the bowl: "Your table is waiting", with the reservation button
// Words come from src/content.ts; colours are the brand tokens. The 3D lives in StoryScene.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { journeys, restaurant, services, story } from "@/content";
import Enquiries from "../sections/Enquiries";
import { introDelay } from "../motion/intro";
import { usePrefersReducedMotion } from "../motion/usePrefersReducedMotion";
import type { LabelRefs, StoryLayout, StoryProgress } from "./StoryScene";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

const StoryScene = dynamic(() => import("./StoryScene"), { ssr: false });

// How far the section stays pinned, as a share of the screen height, and where scene 2 sits in it (for the nav links).
const PIN = 3.4;
const WELCOME_AT = 0.47;

const eyebrow = "text-[11px] font-semibold uppercase tracking-[0.32em]";

// Phones get lighter 3D settings (pixel density, shadow detail).
const smallQuery = "(max-width: 640px)";
function useSmallScreen() {
  return useSyncExternalStore(
    (change) => {
      const media = window.matchMedia(smallQuery);
      media.addEventListener("change", change);
      return () => media.removeEventListener("change", change);
    },
    () => window.matchMedia(smallQuery).matches,
    () => false,
  );
}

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
  const layout = useRef<StoryLayout>({ tossBottom: 520, welcomeBottom: 420, servedBottom: 360 });
  const tossWords = useRef<HTMLDivElement>(null);
  const welcomeWords = useRef<HTMLDivElement>(null);
  const servedWords = useRef<HTMLUListElement>(null);

  // Measure where the words end (layout positions, unaffected by the scroll animation) whenever the size changes.
  useEffect(() => {
    const measure = () => {
      const bottom = (element: HTMLElement | null) => {
        let y = 0;
        for (let node: HTMLElement | null = element; node && node !== root.current; node = node.offsetParent as HTMLElement | null) y += node.offsetTop;
        return y + (element?.offsetHeight ?? 0);
      };
      layout.current = { tossBottom: bottom(tossWords.current), welcomeBottom: bottom(welcomeWords.current), servedBottom: bottom(servedWords.current) };
      root.current!.style.setProperty("--split", `${layout.current.tossBottom + 20}px`);
    };
    measure();
    // Headings change height once the web fonts arrive, so measure again then.
    document.fonts?.ready.then(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);
  const labels = useRef<LabelRefs>(story.ingredients.map(() => ({ box: null, line: null, dot: null })));
  const [visible, setVisible] = useState(true);
  const reduced = usePrefersReducedMotion();
  const small = useSmallScreen();

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);

  useGSAP(
    () => {
      const p = progress.current;
      const q = gsap.utils.selector(root);

      // Reduced motion: no pin, no scrub. Scene 1 stays as it is; the welcome text follows as a normal section.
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
          scrollTrigger: { trigger: root.current, start: "top top", end: `+=${PIN * 100}%`, pin: true, scrub: 1, anticipatePin: 1 },
        })
        .to({}, { duration: 1 })
        // 01 → 02: the light panel wipes up, scene 1 lifts away, the twirl stretches into a spiral.
        .to(q("[data-scene=toss]"), { yPercent: -30, autoAlpha: 0, duration: 1.2, ease: "power2.in" }, 1)
        .to(q("[data-panel=second]"), { yPercent: 0, duration: 2, ease: "power2.inOut" }, 1)
        .to(p, { explode: 1, duration: 2.6, ease: "power1.inOut" }, 1.6)
        .to(q("[data-fade=ballet]"), { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.12 }, 2.8)
        .to(balletLines, { yPercent: 0, duration: 0.9, stagger: 0.12, ease: "power3.out" }, 2.9)
        .to(p, { labels: 1, duration: 1.4 }, 3.6)
        // Hold on the welcome and the spiral, then clear them.
        .to(p, { labels: 0, duration: 0.8 }, 5.8)
        .to(balletLines, { yPercent: -OUT, duration: 0.7, stagger: 0.06, ease: "power2.in" }, 6)
        .to(q("[data-fade=ballet]"), { autoAlpha: 0, duration: 0.5 }, 6)
        // 02 → 03: everything drops back into the bowl.
        .to(p, { assemble: 1, duration: 2.2, ease: "power2.inOut" }, 6.3)
        .to(q("[data-fade=plate]"), { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.1 }, 7.4)
        .to(plateLines, { yPercent: 0, duration: 0.9, stagger: 0.12, ease: "power3.out" }, 7.5)
        .to(q("[data-cta=plate]"), { autoAlpha: 1, y: 0, duration: 0.6 }, 8.5)
        .to({}, { duration: 1 }, 9.1);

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
          <span id="services" aria-hidden="true" className="pointer-events-none absolute left-0 h-px w-px" style={{ top: `calc(${WELCOME_AT * PIN * 100}svh + 112px)` }} />
        </>
      )}

      <section ref={root} id="top" aria-label={restaurant.name} className="relative h-svh min-h-[36rem] overflow-hidden bg-white">
        {/* Scene 1 background: white behind the words, a light brand-green gradient behind the dish.
            Wide screens split left / right at the middle; phones split top / bottom where the words end (--split). */}
        <div data-panel="first" aria-hidden="true" className="absolute inset-0 bg-white">
          <div className="absolute inset-x-0 top-(--split,60%) bottom-0 bg-[radial-gradient(70%_60%_at_55%_55%,#ffffff_0%,transparent_60%),linear-gradient(165deg,#eef8e4_0%,#d6efbf_55%,#b9e392_100%)] lg:inset-y-0 lg:top-0 lg:left-1/2">
            <div className="absolute inset-0 bg-[radial-gradient(45%_40%_at_50%_62%,rgb(100_188_31/0.18),transparent_70%)]" />
          </div>
        </div>
        {/* Scenes 2 and 3 background: the brand's light green, with a soft leaf glow */}
        <div
          data-panel="second"
          aria-hidden="true"
          className="absolute inset-0 translate-y-full bg-surface bg-[radial-gradient(60%_55%_at_70%_45%,rgb(177_226_140/0.35),transparent_70%)]"
        >
          {/* The liquid top edge; its shape is redrawn every frame while the panel moves */}
          <svg viewBox="0 0 100 80" preserveAspectRatio="none" className="absolute inset-x-0 bottom-full h-20 w-full text-surface">
            <path data-liquid-edge d="M0,80 L100,80 Z" fill="currentColor" />
          </svg>
        </div>

        {/* 3D, between the backgrounds and the words. It never takes the pointer, so scrolling always works. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
          <Canvas
            dpr={[1, small ? 1.5 : 2]}
            shadows
            gl={{ toneMappingExposure: 1.05 }}
            camera={{ position: [0, 0.9, 7.5], fov: 35 }}
            frameloop={visible ? "always" : "never"}
            onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
          >
            {/* A food-photography setup: warm soft key from above-front casting shadows, cool fill, green-tinted rim. */}
            <ambientLight intensity={0.25} />
            <spotLight
              position={[2.5, 6, 4.5]}
              angle={0.5}
              penumbra={1}
              intensity={120}
              color="#fff1dc"
              castShadow
              shadow-mapSize={small ? [1024, 1024] : [2048, 2048]}
              shadow-bias={-0.0004}
              shadow-normalBias={0.02}
            />
            <directionalLight position={[-5, 2.5, 3]} intensity={0.6} color="#e8f0ff" />
            <directionalLight position={[-2, 3, -5]} intensity={1.4} color="#d9f2c2" />
            {/* Soft boxes all round, so the glazed bowl and glossy sauce have something bright to reflect */}
            <Environment resolution={256}>
              <Lightformer form="rect" intensity={3} position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[8, 4, 1]} color="#fff6ea" />
              <Lightformer form="rect" intensity={1.6} position={[-5, 1.5, 1]} rotation-y={Math.PI / 2} scale={[5, 3, 1]} color="#ffffff" />
              <Lightformer form="rect" intensity={1.2} position={[5, 1, 0]} rotation-y={-Math.PI / 2} scale={[5, 3, 1]} color="#fff2df" />
              <Lightformer form="rect" intensity={0.8} position={[0, 1, -5]} scale={[8, 3, 1]} color="#cfe9b8" />
              <Lightformer form="ring" intensity={1.5} position={[2, 3, 5]} scale={2} color="#ffffff" />
            </Environment>
            <StoryScene progress={progress} labels={labels} layout={layout} />
          </Canvas>
        </div>

        {/* Ingredient labels: positioned every frame by StoryScene */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 text-foreground">
          <svg className="absolute inset-0 h-full w-full overflow-visible text-brand-deep">
            {story.ingredients.map((name, i) => (
              <g key={name}>
                <line
                  ref={(line) => {
                    labels.current[i].line = line;
                  }}
                  stroke="currentColor"
                  strokeWidth="1"
                  style={{ opacity: 0 }}
                />
                <circle
                  ref={(dot) => {
                    labels.current[i].dot = dot;
                  }}
                  r="2.5"
                  fill="currentColor"
                  style={{ opacity: 0 }}
                />
              </g>
            ))}
          </svg>
          {story.ingredients.map((name, i) => (
            <div
              key={name}
              ref={(box) => {
                labels.current[i].box = box;
              }}
              className="absolute top-0 left-0 pb-1 font-display text-xs whitespace-nowrap italic sm:text-base"
              style={{ opacity: 0 }}
            >
              {name}
            </div>
          ))}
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

        {/* 03 Served: "What we do", the heading, the four services around the bowl, and the reservation button */}
        {/* Click-through layer: it covers scene 1 while transparent, so only its own button takes clicks. */}
        <div data-scene="plate" className="invisible pointer-events-none absolute inset-0 z-20 flex flex-col items-center px-6 pt-28 pb-10 text-center text-foreground">
          <p data-fade="plate" className={`${eyebrow} text-brand-deep`}>
            {story.welcome.servicesTitle}
          </p>
          <h2 data-split="plate" className="mt-3 font-display text-[clamp(2.2rem,5vw,4.6rem)] leading-[1.05]">
            {story.plate.title}
          </h2>
          {/* Phones: a 2 x 2 grid under the heading. Wide screens: two cards either side of the bowl. */}
          <ul ref={servedWords} aria-label={story.welcome.servicesTitle} className="mt-5 grid w-full max-w-md grid-cols-2 gap-1.5 sm:gap-2 lg:hidden">
            {services.map((service) => (
              <ServiceCard key={service.title} service={service} fade={{ "data-fade": "plate" }} />
            ))}
          </ul>
          <ul aria-label={story.welcome.servicesTitle} className="absolute top-[52%] left-[max(1.5rem,5vw)] hidden w-[clamp(13rem,19vw,17rem)] -translate-y-1/2 flex-col gap-4 lg:flex">
            {services.slice(0, 2).map((service) => (
              <ServiceCard key={service.title} service={service} fade={{ "data-fade": "plate" }} />
            ))}
          </ul>
          <ul aria-label={story.welcome.servicesTitle} className="absolute top-[52%] right-[max(1.5rem,5vw)] hidden w-[clamp(13rem,19vw,17rem)] -translate-y-1/2 flex-col gap-4 lg:flex">
            {services.slice(2).map((service) => (
              <ServiceCard key={service.title} service={service} fade={{ "data-fade": "plate" }} />
            ))}
          </ul>
          <Link data-cta="plate" href={journeys.reserve.href} className="bg-leaf-button pointer-events-auto mt-auto rounded-full px-8 py-3 text-sm font-semibold shadow-lg transition-transform hover:-translate-y-0.5">
            {story.plate.cta}
          </Link>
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
