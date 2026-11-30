"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, useGLTF } from "@react-three/drei";
import { Box3, Group, Vector3 } from "three";
import { hero } from "@/content";
import { usePrefersReducedMotion } from "../motion/usePrefersReducedMotion";
import ClocheLoop from "./ClocheLoop";

// Your own .glb, centred and scaled to fit the same space.
function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const { scale, position } = useMemo(() => {
    const box = new Box3().setFromObject(scene);
    const size = box.getSize(new Vector3());
    const centre = box.getCenter(new Vector3());
    const fit = 2.8 / (Math.max(size.x, size.y, size.z) || 1);
    return { scale: fit, position: centre.multiplyScalar(-fit).toArray() };
  }, [scene]);

  return <primitive object={scene} scale={scale} position={position} />;
}

function Spin({ children, still }: { children: React.ReactNode; still: boolean }) {
  const ref = useRef<Group>(null);

  useFrame((_, delta) => {
    if (ref.current && !still) ref.current.rotation.y += delta * 0.35;
  });

  return <group ref={ref}>{children}</group>;
}

export default function HeroScene() {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const still = usePrefersReducedMotion();

  // Stop drawing once the hero is scrolled out of view.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(container.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container} aria-hidden="true" className="h-full w-full">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 1.4, 5.2], fov: 38 }}
        frameloop={visible ? "always" : "never"}
        // Lets a finger swipe scroll the page instead of being captured by the canvas.
        style={{ touchAction: "pan-y" }}
      >
        <ambientLight intensity={0.35} />
        {/* Warm key light from above-front, cool green rim from behind, as in the studio script. */}
        <spotLight position={[2.5, 5, 3]} angle={0.5} penumbra={0.8} intensity={60} color="#ffe2b8" />
        <directionalLight position={[-3, 2, -4]} intensity={1.6} color="#b1e28c" />
        <Environment resolution={256}>
          <Lightformer intensity={3} position={[0, 4, 2]} scale={[6, 2, 1]} color="#fff1da" />
          <Lightformer intensity={1.5} position={[-4, 1, 1]} rotation-y={Math.PI / 2} scale={[4, 3, 1]} color="#b1e28c" />
          <Lightformer intensity={1} position={[4, 1, -2]} rotation-y={-Math.PI / 2} scale={[4, 3, 1]} />
        </Environment>
        {hero.model ? (
          <Spin still={still}>
            <Suspense fallback={null}>
              <Model url={hero.model} />
            </Suspense>
          </Spin>
        ) : (
          <ClocheLoop still={still} />
        )}
        <ContactShadows position={[0, -0.71, 0]} opacity={0.55} scale={5} blur={2.6} far={1.5} color="#0d1a08" />
      </Canvas>
    </div>
  );
}
