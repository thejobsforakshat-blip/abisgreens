"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { journeys } from "@/content";
import ReservationSheet from "./ReservationSheet";
import Scene, { createWalker } from "./Scene";
import { tables } from "./tables";

const walkKeys = ["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright"];

const pad = [
  { key: "arrowleft", label: "Turn left", icon: "↺" },
  { key: "w", label: "Walk forward", icon: "↑" },
  { key: "s", label: "Walk back", icon: "↓" },
  { key: "arrowright", label: "Turn right", icon: "↻" },
];

export default function BookingExperience() {
  const walkerRef = useRef(createWalker());
  const [selected, setSelected] = useState<number | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const walker = walkerRef.current;
    const typing = (target: EventTarget | null) => target instanceof HTMLInputElement;
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (!walkKeys.includes(key) || typing(event.target) || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      walker.keys.add(key);
    };
    const up = (event: KeyboardEvent) => walker.keys.delete(event.key.toLowerCase());
    const clear = () => walker.keys.clear();

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      clear();
    };
  }, []);

  // Picking from the list walks the camera to the table.
  function goTo(id: number) {
    const table = tables.find((item) => item.id === id)!;
    setSelected(id);
    walkerRef.current.goal = { x: table.x, z: table.z + 3.4, yaw: 0, pitch: -0.34 };
  }

  // Phones: the garden takes a fixed share of the screen and the form scrolls below. Wider: side by side.
  return (
    <main id="main" className="flex flex-col pt-24 md:h-svh md:flex-row">
      <div
        className="relative h-[58svh] min-h-72 touch-none select-none md:h-auto md:min-h-0 md:flex-1"
        onPointerDown={(event) => (drag.current = { x: event.clientX, y: event.clientY })}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onPointerLeave={() => (drag.current = null)}
        onPointerMove={(event) => {
          if (!drag.current) return;
          const walker = walkerRef.current;
          walker.goal = null;
          walker.yaw += (event.clientX - drag.current.x) * 0.005;
          walker.pitch = Math.max(-0.7, Math.min(0.4, walker.pitch + (event.clientY - drag.current.y) * 0.004));
          drag.current = { x: event.clientX, y: event.clientY };
        }}
      >
        <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 60, position: [0, 1.7, 12.5] }}>
          <Suspense fallback={null}>
            <Scene walkerRef={walkerRef} selected={selected} onSelect={setSelected} />
          </Suspense>
        </Canvas>

        <p className="pointer-events-none absolute inset-x-0 top-3 px-4 text-center text-xs font-medium">
          <span className="rounded-full bg-background/85 px-3 py-1">
            Drag to look · <span className="hidden md:inline">W A S D or arrows</span>
            <span className="md:hidden">the buttons</span> to walk
          </span>
        </p>

        <div className="absolute inset-x-0 bottom-4 flex justify-center gap-3">
          {pad.map((button) => (
            <button
              key={button.key}
              type="button"
              aria-label={button.label}
              onPointerDown={(event) => {
                event.stopPropagation();
                event.currentTarget.setPointerCapture(event.pointerId);
                walkerRef.current.keys.add(button.key);
              }}
              onPointerUp={() => walkerRef.current.keys.delete(button.key)}
              onPointerCancel={() => walkerRef.current.keys.delete(button.key)}
              onLostPointerCapture={() => walkerRef.current.keys.delete(button.key)}
              className="h-12 w-12 rounded-full bg-background/90 text-xl shadow active:bg-brand"
            >
              {button.icon}
            </button>
          ))}
        </div>
      </div>

      <aside data-lenis-prevent className="bg-background p-5 md:w-96 md:overflow-y-auto">
        <h1 className="mb-1 font-display text-2xl">{journeys.reserve.label}</h1>
        <p className="mb-4 text-xs text-muted">Sample floor plan. The restaurant confirms availability.</p>
        <ReservationSheet table={tables.find((item) => item.id === selected)} onPick={goTo} />
      </aside>
    </main>
  );
}
