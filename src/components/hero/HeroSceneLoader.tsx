"use client";

import dynamic from "next/dynamic";

// Three.js is large, so it loads after the page text and only in the browser.
const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false });

export default function HeroSceneLoader() {
  return <HeroScene />;
}
