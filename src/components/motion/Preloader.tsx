"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { introDelay } from "./intro";

const MAX_WAIT_MS = 5000; // Never hold the page longer than this, even on a slow connection.

// Shown once, when the site is first opened. The animation itself is CSS, so it starts before JavaScript loads.
export default function Preloader() {
  const [stage, setStage] = useState<"loading" | "leaving" | "done">("loading");

  useEffect(() => {
    let timer: number;
    const leave = () => {
      timer = window.setTimeout(() => setStage("leaving"), introDelay() * 1000);
    };
    const limit = window.setTimeout(() => setStage("leaving"), MAX_WAIT_MS);

    if (document.readyState === "complete") leave();
    else window.addEventListener("load", leave, { once: true });

    return () => {
      window.removeEventListener("load", leave);
      window.clearTimeout(timer);
      window.clearTimeout(limit);
    };
  }, []);

  useEffect(() => {
    if (stage !== "leaving") return;
    const timer = window.setTimeout(() => setStage("done"), 700);
    return () => window.clearTimeout(timer);
  }, [stage]);

  if (stage === "done") return null;

  return (
    <div role="status" aria-label="Loading Abis Greens" className={`preloader ${stage === "leaving" ? "preloader-leaving" : ""}`}>
      <div className="preloader-badge">
        <svg viewBox="0 0 200 200" aria-hidden="true" className="absolute inset-0 h-full w-full -rotate-90">
          <defs>
            <linearGradient id="leaf-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#b1e28c" />
              <stop offset="0.5" stopColor="#64bc1f" />
              <stop offset="1" stopColor="#3d7a16" />
            </linearGradient>
          </defs>
          <circle cx="100" cy="100" r="96" fill="none" stroke="#f3f9ee" strokeWidth="4" />
          <circle cx="100" cy="100" r="96" fill="none" stroke="url(#leaf-ring)" strokeWidth="4" strokeLinecap="round" pathLength="1" className="preloader-ring" />
        </svg>
        <Image src="/images/logo-mark.png" alt="" width={224} height={232} loading="eager" className="preloader-mark" />
      </div>
      <Image src="/images/logo-name.png" alt="" width={336} height={92} loading="eager" className="preloader-name" />
    </div>
  );
}
