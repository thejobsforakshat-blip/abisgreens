"use client";

import { useMemo, type RefObject } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { CanvasTexture, DoubleSide, SRGBColorSpace } from "three";
import { tableRadius, tables, type Table } from "./tables";

// Shared, mutable walking state. It changes every frame, so it lives outside React state.
export type Walker = {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  keys: Set<string>;
  goal: { x: number; z: number; yaw: number; pitch: number } | null;
};

export const createWalker = (): Walker => ({ x: 0, z: 12.5, yaw: 0, pitch: -0.12, keys: new Set(), goal: null });

function blocked(x: number, z: number) {
  if (x < -10 || x > 10 || z < -10.5 || z > 13.5) return true;
  return tables.some((table) => Math.hypot(x - table.x, z - table.z) < tableRadius(table.seats) + 0.45);
}

function Walk({ walkerRef }: { walkerRef: RefObject<Walker> }) {
  useFrame(({ camera }, delta) => {
    const w = walkerRef.current;
    const step = Math.min(delta, 0.05);
    const has = (...names: string[]) => names.some((name) => w.keys.has(name));
    const turn = Number(has("arrowleft", "q")) - Number(has("arrowright", "e"));
    const forward = Number(has("w", "arrowup")) - Number(has("s", "arrowdown"));
    const side = Number(has("d")) - Number(has("a"));

    if (turn || forward || side) w.goal = null;

    if (w.goal) {
      const ease = 1 - Math.exp(-4 * step);
      w.x += (w.goal.x - w.x) * ease;
      w.z += (w.goal.z - w.z) * ease;
      // Turn the short way round.
      w.yaw += Math.atan2(Math.sin(w.goal.yaw - w.yaw), Math.cos(w.goal.yaw - w.yaw)) * ease;
      w.pitch += (w.goal.pitch - w.pitch) * ease;
      if (Math.hypot(w.goal.x - w.x, w.goal.z - w.z) < 0.02) w.goal = null;
    } else {
      w.yaw += turn * step * 1.8;
      const speed = step * 4;
      const dx = (-Math.sin(w.yaw) * forward + Math.cos(w.yaw) * side) * speed;
      const dz = (-Math.cos(w.yaw) * forward - Math.sin(w.yaw) * side) * speed;
      // Checking each axis separately lets the visitor slide along obstacles.
      if (!blocked(w.x + dx, w.z)) w.x += dx;
      if (!blocked(w.x, w.z + dz)) w.z += dz;
    }

    camera.position.set(w.x, 1.7, w.z);
    camera.rotation.set(w.pitch, w.yaw, 0, "YXZ");
  });

  return null;
}

function useLabel(text: string, background: string, color: string, width = 128) {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = 128;
    const context = canvas.getContext("2d")!;
    context.fillStyle = background;
    context.fillRect(0, 0, width, 128);
    context.fillStyle = color;
    context.font = "bold 72px Arial";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, width / 2, 68);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, [text, background, color, width]);
}

function DiningTable({ table, selected, onSelect }: { table: Table; selected: boolean; onSelect: () => void }) {
  const radius = tableRadius(table.seats);
  const label = useLabel(String(table.id), selected ? "#64bc1f" : "#232423", selected ? "#232423" : "#ffffff");

  const click = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta < 6) onSelect(); // A longer movement is a look-around drag, not a tap.
  };

  return (
    <group position={[table.x, 0, table.z]} onClick={click}>
      <mesh position={[0, 0.76, 0]} castShadow>
        <cylinderGeometry args={[radius, radius, 0.08, 40]} />
        <meshStandardMaterial color={selected ? "#b1e28c" : "#f6f2e9"} />
      </mesh>
      <mesh position={[0, 0.37, 0]}>
        <cylinderGeometry args={[0.08, 0.28, 0.74, 16]} />
        <meshStandardMaterial color="#232423" />
      </mesh>
      {Array.from({ length: table.seats }, (_, index) => {
        const angle = (index / table.seats) * Math.PI * 2;
        const distance = radius + 0.3;
        return (
          <group key={index} position={[Math.sin(angle) * distance, 0, Math.cos(angle) * distance]} rotation-y={angle}>
            <mesh position={[0, 0.45, 0]} castShadow>
              <boxGeometry args={[0.42, 0.08, 0.42]} />
              <meshStandardMaterial color="#8a5a33" />
            </mesh>
            <mesh position={[0, 0.75, 0.18]} castShadow>
              <boxGeometry args={[0.42, 0.55, 0.06]} />
              <meshStandardMaterial color="#8a5a33" />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <boxGeometry args={[0.3, 0.44, 0.3]} />
              <meshStandardMaterial color="#5e3d22" />
            </mesh>
          </group>
        );
      })}
      {selected && (
        <mesh position={[0, 0.03, 0]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[radius + 0.7, radius + 0.85, 48]} />
          <meshBasicMaterial color="#64bc1f" side={DoubleSide} />
        </mesh>
      )}
      <sprite position={[0, 1.5, 0]} scale={[0.3, 0.3, 1]}>
        <spriteMaterial map={label} />
      </sprite>
    </group>
  );
}

function Palm({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.18, 3.2, 10]} />
        <meshStandardMaterial color="#8b7355" />
      </mesh>
      {Array.from({ length: 7 }, (_, index) => (
        <group key={index} position={[0, 3.2, 0]} rotation-y={(index / 7) * Math.PI * 2}>
          <mesh position={[0, -0.1, 0.75]} rotation-x={0.35} scale={[0.22, 0.05, 0.85]} castShadow>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color="#3d7a16" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const hedges = [-1, 1].flatMap((side) => Array.from({ length: 9 }, (_, i) => [side * 1.9, 12 - i * 1.5] as const));

function Garden() {
  const logo = useTexture("/images/logo.png", (texture) => {
    texture.colorSpace = SRGBColorSpace;
  });
  const name = useLabel("ABIS GREENS", "#232423", "#64bc1f", 640);

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#6f9c4a" />
      </mesh>
      {/* Entrance path and pavilion floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 5]} receiveShadow>
        <planeGeometry args={[2.8, 18]} />
        <meshStandardMaterial color="#c9a98a" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, -7.5]} receiveShadow>
        <planeGeometry args={[18, 7.5]} />
        <meshStandardMaterial color="#d9d2c3" />
      </mesh>

      {/* Back wall, sign and pavilion roof */}
      <mesh position={[0, 2, -11.4]} receiveShadow>
        <boxGeometry args={[19, 4, 0.3]} />
        <meshStandardMaterial color="#7a5238" />
      </mesh>
      <mesh position={[0, 2.9, -11.2]}>
        <planeGeometry args={[6, 1.2]} />
        <meshBasicMaterial map={name} />
      </mesh>
      <mesh position={[0, 1.45, -11.2]}>
        <circleGeometry args={[0.8, 48]} />
        <meshBasicMaterial map={logo} />
      </mesh>
      <mesh position={[0, 3.95, -9.4]}>
        <boxGeometry args={[19, 0.2, 4.2]} />
        <meshStandardMaterial color="#3d7a16" />
      </mesh>
      {[-9, -4, 4, 9].map((x) => (
        <mesh key={x} position={[x, 1.95, -7.5]} castShadow>
          <boxGeometry args={[0.22, 3.9, 0.22]} />
          <meshStandardMaterial color="#232423" />
        </mesh>
      ))}

      {hedges.map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x, 0.25, z]} scale={[0.4, 0.35, 0.6]} castShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#4f8f25" flatShading />
        </mesh>
      ))}
      {[-9.5, 9.5].flatMap((x) => [10, 4, -2].map((z) => <Palm key={`${x},${z}`} x={x} z={z} />))}
    </>
  );
}

export default function Scene({
  walkerRef,
  selected,
  onSelect,
}: {
  walkerRef: RefObject<Walker>;
  selected: number | null;
  onSelect: (id: number) => void;
}) {
  return (
    <>
      <color attach="background" args={["#cfe6f2"]} />
      <fog attach="fog" args={["#cfe6f2", 22, 48]} />
      <hemisphereLight args={["#ffffff", "#5c7a45", 1.4]} />
      <directionalLight
        position={[6, 10, 6]}
        intensity={1.8}
        color="#fff2d8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
      />
      <Garden />
      {tables.map((table) => (
        <DiningTable key={table.id} table={table} selected={selected === table.id} onSelect={() => onSelect(table.id)} />
      ))}
      <Walk walkerRef={walkerRef} />
    </>
  );
}
