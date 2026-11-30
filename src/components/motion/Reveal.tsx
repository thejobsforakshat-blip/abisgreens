"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { introDelay } from "./intro";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Fades its direct children up, one after another, when they scroll into view.
export default function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(ref.current!.children, {
          y: 32,
          opacity: 0,
          duration: 0.9,
          // Content already on screen waits for the loading screen; content further down does not.
          delay: ref.current!.getBoundingClientRect().top < window.innerHeight ? introDelay() : 0,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: { trigger: ref.current, start: "top 85%", once: true },
        });
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
