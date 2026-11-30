"use client";

// "The Emerald Cloche of Flavors": a 40-second loop built in code, following the animation script.
//  0–10 s  the dome hovers while the placeholder spheres bloom into food; steam curls from under the rim
// 10–20 s  the dome lifts and tilts back out of frame, steam bursts, coriander settles on the curry
// 20–30 s  the plate turns slowly; the sauce bubbles, steam keeps rising
// 30–40 s  the dome comes back down and the food returns to spheres, so 40 s meets 0 s seamlessly
import { useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CanvasTexture, CatmullRomCurve3, DoubleSide, Group, Mesh, SRGBColorSpace, Sprite, SpriteMaterial, Vector2, Vector3 } from "three";

const LOOP = 40;

// --- timing helpers -------------------------------------------------------
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, t: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const backOut = (x: number) => {
  const c = 1.7;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};

// How far each food has bloomed out of its sphere (0 sphere, 1 food).
function bloom(t: number, stagger: number) {
  if (t < 30) return smooth(2 + stagger, 7 + stagger, t);
  return 1 - smooth(34 + stagger * 0.5, 38.5 + stagger * 0.5, t);
}

// Camera keyframes: distance, angle around, angle above. The last equals the first.
const keys = [
  { t: 0, r: 5.9, az: 0.38, el: 0.3 },
  { t: 10, r: 5.1, az: 0.2, el: 0.3 },
  { t: 20, r: 5.0, az: -0.32, el: 0.42 },
  { t: 30, r: 4.6, az: 0.42, el: 0.56 },
  { t: 40, r: 5.9, az: 0.38, el: 0.3 },
];

function cameraAt(t: number) {
  const i = Math.min(keys.length - 2, Math.floor(t / 10));
  const a = keys[i];
  const b = keys[i + 1];
  const k = smooth(a.t, b.t, t);
  return { r: lerp(a.r, b.r, k), az: lerp(a.az, b.az, k), el: lerp(a.el, b.el, k) };
}

// A tiny seeded random, so server-free renders stay identical between visits.
function random(seed: number) {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

// --- shapes ---------------------------------------------------------------
const plateProfile = [
  [0, 0],
  [1.15, 0],
  [1.5, 0.12],
  [1.55, 0.16],
  [1.45, 0.17],
  [1.12, 0.08],
  [0, 0.08],
].map(([x, y]) => new Vector2(x, y));

// A small copper handi with a flared lip.
const handiProfile = [
  [0, 0],
  [0.2, 0],
  [0.3, 0.06],
  [0.35, 0.16],
  [0.33, 0.26],
  [0.31, 0.3],
  [0.35, 0.34],
  [0.37, 0.355],
  [0.34, 0.36],
  [0.3, 0.32],
].map(([x, y]) => new Vector2(x, y));

const SURFACE = 0.08; // top of the plate
const CURRY = 0.29; // height of the sauce inside the handi

// The old placeholder spheres: [x, y, z, radius, colour]. Their spots become the food locators.
const spheres: [number, number, number, number, string][] = [
  [0, 0.32, -0.05, 0.3, "#a8431f"],
  [0.42, 0.22, 0.2, 0.18, "#c96a2b"],
  [-0.4, 0.22, 0.24, 0.19, "#8f3a1c"],
  [-0.45, 0.2, -0.38, 0.16, "#5d7a34"],
  [0.45, 0.2, -0.36, 0.16, "#e0b23c"],
];

// Where each dish sits on the plate, and how big: [x, z, scale]. Same order as the spheres it grows from.
const servings: [number, number, number][] = [
  [0, -0.18, 1.45], // curry handi, centre back
  [0.56, 0.32, 1.35], // roasted potatoes, front right
  [-0.52, 0.36, 1.35], // cherry tomatoes, front left
  [-0.66, -0.2, 1.8], // peppers, left
  [0.62, -0.32, 1.7], // broccolini, right
];

function swirl() {
  const points = Array.from({ length: 60 }, (_, i) => {
    const k = i / 59;
    const angle = k * Math.PI * 5;
    const radius = 0.02 + k * 0.2;
    return new Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  });
  return new CatmullRomCurve3(points);
}

// Soft, uneven puffs drawn once on a canvas and reused by every steam wisp.
function steamTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  for (let i = 0; i < 14; i++) {
    const x = size / 2 + (random(i + 1) - 0.5) * 50;
    const y = size / 2 + (random(i + 21) - 0.5) * 70;
    const r = 18 + random(i + 41) * 28;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.22)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

// --- food -----------------------------------------------------------------
function Curry({ bubbles, leaves }: { bubbles: React.RefObject<(Mesh | null)[]>; leaves: React.RefObject<Group | null> }) {
  const curve = useMemo(() => swirl(), []);
  return (
    <group>
      <mesh castShadow>
        <latheGeometry args={[handiProfile, 64]} />
        <meshPhysicalMaterial color="#b5653a" metalness={0.85} roughness={0.28} clearcoat={0.6} side={DoubleSide} />
      </mesh>
      {/* Glossy makhani sauce */}
      <mesh position={[0, CURRY, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.315, 48]} />
        <meshPhysicalMaterial color="#b9431a" roughness={0.12} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
      {/* Paneer cubes peeking out of the sauce */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.7 + 0.4) * 0.17, CURRY + 0.02, Math.sin(i * 1.7 + 0.4) * 0.17]} rotation={[0.3, i, 0.2]}>
          <boxGeometry args={[0.07, 0.06, 0.07]} />
          <meshStandardMaterial color="#f2dfb9" roughness={0.6} />
        </mesh>
      ))}
      {/* Swirl of fresh cream */}
      <mesh position={[0, CURRY + 0.006, 0]}>
        <tubeGeometry args={[curve, 120, 0.011, 8, false]} />
        <meshStandardMaterial color="#fbf3e4" roughness={0.35} />
      </mesh>
      {/* Simmer bubbles */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            bubbles.current[i] = mesh;
          }}
          position={[Math.cos(i * 2.4) * (0.08 + random(i) * 0.18), CURRY, Math.sin(i * 2.4) * (0.08 + random(i) * 0.18)]}
        >
          <sphereGeometry args={[0.016, 12, 12]} />
          <meshPhysicalMaterial color="#d9622c" roughness={0.05} clearcoat={1} />
        </mesh>
      ))}
      {/* Coriander leaves that settle at the reveal */}
      <group ref={leaves}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[Math.cos(i * 1.1) * 0.13 * random(i + 3), CURRY + 0.03, Math.sin(i * 1.1) * 0.15 * random(i + 5)]} rotation={[-Math.PI / 2 + 0.2, 0, i]} scale={[1, 0.7, 1]}>
            <circleGeometry args={[0.04, 7]} />
            <meshStandardMaterial color="#3f8f2a" roughness={0.45} side={DoubleSide} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Potatoes() {
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} position={[Math.cos(i * 1.26) * 0.12, 0.06, Math.sin(i * 1.26) * 0.12]} rotation={[random(i) * 2, i, random(i + 9)]}>
          <mesh scale={[1, 0.78, 0.9]} castShadow>
            <sphereGeometry args={[0.085, 24, 18]} />
            <meshPhysicalMaterial color="#d6a13f" roughness={0.42} clearcoat={0.5} clearcoatRoughness={0.3} />
          </mesh>
          {/* Herb flecks */}
          {[0, 1, 2].map((j) => (
            <mesh key={j} position={[(random(i * 3 + j) - 0.5) * 0.1, 0.06, (random(i * 7 + j) - 0.5) * 0.1]} rotation={[0, j, 0]}>
              <boxGeometry args={[0.03, 0.006, 0.008]} />
              <meshStandardMaterial color="#35681f" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Tomatoes() {
  return (
    <group>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[Math.cos(i * 1.57 + 0.5) * 0.1, 0.07, Math.sin(i * 1.57 + 0.5) * 0.1]}>
          <mesh castShadow>
            <sphereGeometry args={[0.07, 24, 18]} />
            <meshPhysicalMaterial color="#d42c1c" roughness={0.18} clearcoat={1} clearcoatRoughness={0.1} />
          </mesh>
          {/* Charred blister */}
          <mesh position={[0.03, 0.04, 0.03]} scale={[1, 0.4, 1]}>
            <sphereGeometry args={[0.025, 10, 8]} />
            <meshStandardMaterial color="#3a1a10" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.07, 0]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.022, 5]} />
            <meshStandardMaterial color="#4b8a2a" side={DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Peppers() {
  const colours = ["#d8321e", "#f2b81e", "#4f9a2f", "#e8551e", "#f2b81e"];
  return (
    <group>
      {colours.map((colour, i) => (
        <mesh key={i} position={[(random(i + 2) - 0.5) * 0.22, 0.035, (random(i + 6) - 0.5) * 0.22]} rotation={[Math.PI / 2, 0, i * 1.3]} castShadow>
          <torusGeometry args={[0.07, 0.02, 8, 18, Math.PI * 0.85]} />
          <meshPhysicalMaterial color={colour} roughness={0.25} clearcoat={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function Broccolini() {
  return (
    <group>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0, 0.03, (i - 1) * 0.08]} rotation={[0, 0.5 + i * 0.35, 0]}>
          <mesh rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.014, 0.018, 0.24, 8]} />
            <meshStandardMaterial color="#76a83f" roughness={0.5} />
          </mesh>
          {[0, 1, 2, 3, 4, 5, 6].map((j) => (
            <mesh key={j} position={[0.13 + random(i * 9 + j) * 0.04, 0.02 + random(j + i) * 0.03, (random(i * 5 + j) - 0.5) * 0.06]}>
              <sphereGeometry args={[0.026, 10, 8]} />
              <meshStandardMaterial color="#2f6b1f" roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// --- the loop --------------------------------------------------------------
const WISPS = 14;

// For checking a phase: /?cloche=15 holds the loop at 15 seconds.
function heldMoment() {
  const value = new URLSearchParams(window.location.search).get("cloche");
  return value === null ? null : Number(value) % LOOP;
}

export default function ClocheLoop({ still }: { still: boolean }) {
  const time = useRef(0);
  const [held] = useState(heldMoment);
  const plate = useRef<Group>(null);
  const dome = useRef<Group>(null);
  const placeholders = useRef<(Mesh | null)[]>([]);
  const foods = useRef<(Group | null)[]>([]);
  const bubbles = useRef<(Mesh | null)[]>([]);
  const leaves = useRef<Group>(null);
  const wisps = useRef<(Sprite | null)[]>([]);
  const camera = useThree((state) => state.camera);
  const steam = useMemo(() => new SpriteMaterial({ map: steamTexture(), transparent: true, depthWrite: false, opacity: 0 }), []);
  const wispMaterials = useMemo(() => Array.from({ length: WISPS }, () => steam.clone()), [steam]);

  useFrame((_, delta) => {
    // Our own clock, so pausing offscreen resumes where it left off. Reduced motion holds the revealed plate.
    if (!still) time.current = (time.current + Math.min(delta, 0.1)) % LOOP;
    const t = held ?? (still ? 22 : time.current);

    // Camera: slow push-in, gentle arc, orbit, then back to the opening frame.
    const view = cameraAt(t);
    camera.position.set(Math.sin(view.az) * Math.cos(view.el) * view.r, Math.sin(view.el) * view.r - 0.35, Math.cos(view.az) * Math.cos(view.el) * view.r);
    camera.lookAt(0, -0.35, 0);

    // Dome: hover, lift and tilt back out of frame, then come down again.
    const lift = smooth(10, 13.5, t) * (1 - smooth(30, 34, t));
    if (dome.current) {
      const hover = 0.2 + Math.sin(t * 1.6) * 0.015 * (1 - lift);
      dome.current.position.y = hover + lift * 2.9;
      dome.current.position.z = -lift * 0.5;
      dome.current.rotation.x = -lift * 0.32;
    }

    // Turntable: one slow turn while the dome is away.
    if (plate.current) plate.current.rotation.y = smooth(20, 34, t) * Math.PI * 2;

    // Spheres bloom into food and back.
    spheres.forEach((_, i) => {
      const m = bloom(t, i * 0.6);
      const sphere = placeholders.current[i];
      const food = foods.current[i];
      if (sphere) sphere.scale.setScalar(Math.max(0.0001, 1 - smooth(0, 0.55, m)));
      if (food) food.scale.setScalar(Math.max(0.0001, backOut(smooth(0.25, 1, m)) * servings[i][2]));
    });

    // Coriander drops in as the dome lifts.
    if (leaves.current) {
      const fall = smooth(10.2, 12.5, t);
      leaves.current.visible = t > 10.2 && t < 35;
      leaves.current.position.y = (1 - fall) * 0.5;
      leaves.current.rotation.y = (1 - fall) * 2.5;
    }

    // Sauce bubbles: grow, then pop, each on its own beat.
    bubbles.current.forEach((bubble, i) => {
      if (!bubble) return;
      const life = (t * 0.7 + random(i + 30)) % 1;
      bubble.scale.setScalar(t > 12 && t < 33 ? Math.max(0.0001, Math.sin(life * Math.PI) * (life < 0.85 ? 1 : 0)) : 0.0001);
    });

    // Steam: faint from under the rim, a burst at the lift, steady over the food, tapering as the dome returns.
    const strength = t < 10 ? smooth(1, 9, t) * 0.35 : t < 14 ? 0.35 + Math.sin(((t - 10) / 4) * Math.PI) * 0.55 : t < 30 ? 0.4 : 0.4 * (1 - smooth(30, 38, t)) + 0.05;
    const fromFood = t > 10 && t < 32;
    wisps.current.forEach((wisp, i) => {
      if (!wisp) return;
      const life = (t / 3.2 + random(i + 50)) % 1;
      const angle = random(i + 70) * Math.PI * 2;
      const base = fromFood ? { x: Math.cos(angle) * 0.3, y: SURFACE + 0.5, z: Math.sin(angle) * 0.3 - 0.18 } : { x: Math.cos(angle) * 1.05, y: SURFACE + 0.05, z: Math.sin(angle) * 1.05 };
      wisp.position.set(base.x + Math.sin(t * 1.3 + i) * 0.08 * life, base.y + life * 1.3, base.z);
      wisp.scale.setScalar(0.25 + life * 0.75);
      wispMaterials[i].opacity = Math.sin(life * Math.PI) * strength;
      wispMaterials[i].rotation = i + life * 0.8;
    });
  });

  return (
    <group position={[0, -0.7, 0]}>
      <group ref={plate}>
        {/* Matte cream ceramic plate */}
        <mesh receiveShadow>
          <latheGeometry args={[plateProfile, 96]} />
          <meshStandardMaterial color="#ece3d2" roughness={0.75} side={DoubleSide} />
        </mesh>

        {spheres.map(([x, y, z, radius, colour], i) => (
          <mesh
            key={`sphere-${i}`}
            ref={(mesh) => {
              placeholders.current[i] = mesh;
            }}
            position={[x, y, z]}
          >
            <sphereGeometry args={[radius, 32, 32]} />
            <meshStandardMaterial color={colour} roughness={0.55} />
          </mesh>
        ))}

        {[<Curry key="curry" bubbles={bubbles} leaves={leaves} />, <Potatoes key="potatoes" />, <Tomatoes key="tomatoes" />, <Peppers key="peppers" />, <Broccolini key="broccolini" />].map((food, i) => (
          <group
            key={i}
            ref={(group) => {
              foods.current[i] = group;
            }}
            position={[servings[i][0], SURFACE, servings[i][1]]}
            scale={0.0001}
          >
            {food}
          </group>
        ))}
      </group>

      {wispMaterials.map((material, i) => (
        <sprite
          key={i}
          ref={(sprite) => {
            wisps.current[i] = sprite;
          }}
          material={material}
        />
      ))}

      {/* Glossy emerald cloche */}
      <group ref={dome} position={[0, 0.2, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[1.08, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial color="#2f9a1c" metalness={1} roughness={0.14} clearcoat={1} clearcoatRoughness={0.05} side={DoubleSide} />
        </mesh>
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[1.08, 0.04, 16, 96]} />
          <meshPhysicalMaterial color="#2f9a1c" metalness={1} roughness={0.14} clearcoat={1} />
        </mesh>
        <mesh position={[0, 1.18, 0]}>
          <sphereGeometry args={[0.14, 32, 32]} />
          <meshPhysicalMaterial color="#2f9a1c" metalness={1} roughness={0.12} clearcoat={1} />
        </mesh>
      </group>
    </group>
  );
}
