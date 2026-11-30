"use client";

// The food models for the taste story, built in code but aimed at realism:
// many thin, slightly different strands instead of neat rings, curved pepper slices with thickness,
// broccoli made of tiny buds, sliced mushrooms, fine seasoning, a glazed plate and a steel fork.
// Small parts are merged into one geometry per model so the scene stays light.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  DoubleSide,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  Quaternion,
  Shape,
  Raycaster,
  RingGeometry,
  ShapeGeometry,
  Sprite,
  SpriteMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  Euler,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const TWIRL_R = 0.34; // radius of the pasta twirl on the fork
export const TWIRL_H = 0.64; // its height

// --- shared helpers ------------------------------------------------------------------
// Seeded random numbers, so every visit draws the same plate.
function rng(seed: number) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

// Paint a whole geometry one colour (as vertex colours), so differently tinted parts can be merged.
function tint(geometry: BufferGeometry, hex: string | Color) {
  const color = new Color(hex);
  const count = geometry.getAttribute("position").count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([color.r, color.g, color.b], i * 3);
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}

function place(geometry: BufferGeometry, position: [number, number, number], rotation: [number, number, number] = [0, 0, 0], scale: [number, number, number] = [1, 1, 1]) {
  geometry.applyMatrix4(new Matrix4().compose(new Vector3(...position), new Quaternion().setFromEuler(new Euler(...rotation)), new Vector3(...scale)));
  return geometry;
}

// Merge non-indexed copies so geometries of different kinds combine cleanly.
const merge = (parts: BufferGeometry[]) => mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)))!;

// --- liquid motion ----------------------------------------------------------------------------
// One clock for every shader, advanced by the scene each frame.
export const liquidTime = { value: 0 };

// 3D simplex noise (Ashima Arts / Stefan Gustavson, MIT), the same noise the liquid-shape-distortions
// reference uses for its flowing shapes. Used here to make the sauce ripple and the pasta sway.
const NOISE = /* glsl */ `
uniform float uTime;
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

type Shader = { uniforms: Record<string, { value: unknown }>; vertexShader: string };

// Strands drift very slightly, as soft cooked pasta does, so nothing looks frozen.
function swayShader(amount: number) {
  return (shader: Shader) => {
    shader.uniforms.uTime = liquidTime;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${NOISE}`).replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      vec3 q = position * 2.4 + vec3(0.0, uTime * 0.35, uTime * 0.12);
      transformed += vec3(snoise(q), snoise(q + 17.0) * 0.5, snoise(q + 31.0)) * ${amount.toFixed(4)};`,
    );
  };
}

// Durum pasta coated in white sauce: creamy, a little uneven from strand to strand.
const pastaTones = ["#f3e3b8", "#eedaa6", "#f6e9c6", "#ead29a", "#f1dfb0"];

function strands(curves: CatmullRomCurve3[], radius: number, random: () => number) {
  return merge(
    curves.map((curve, i) => tint(new TubeGeometry(curve, Math.max(40, curve.points.length * 3), radius * (0.85 + random() * 0.3), 7, false), pastaTones[i % pastaTones.length])),
  );
}

function PastaMaterial({ sway = 0.006 }: { sway?: number }) {
  const onBeforeCompile = useMemo(() => swayShader(sway), [sway]);
  return (
    <meshPhysicalMaterial
      vertexColors
      roughness={0.36}
      clearcoat={0.55}
      clearcoatRoughness={0.28}
      sheen={0.4}
      sheenColor="#fff6dc"
      sheenRoughness={0.5}
      onBeforeCompile={onBeforeCompile}
      customProgramCacheKey={() => `pasta-${sway}`}
    />
  );
}

// --- spaghetti wound on the fork (scene 1, stretched into the spring in scene 2) -------
export function SpaghettiTwirl() {
  const geometry = useMemo(() => {
    const random = rng(7);
    const curves: CatmullRomCurve3[] = [];
    // Wound strands: each its own radius, tilt and pace, so they cross instead of stacking.
    for (let s = 0; s < 20; s++) {
      const radius = TWIRL_R * (0.55 + random() * 0.5);
      const turns = 1.6 + random() * 1.8;
      const phase = random() * Math.PI * 2;
      const span = TWIRL_H * (0.75 + random() * 0.25);
      const offset = (random() - 0.5) * (TWIRL_H - span);
      const tilt = new Quaternion().setFromEuler(new Euler((random() - 0.5) * 0.35, 0, (random() - 0.5) * 0.35));
      const wobble = random() * 10;
      const points = Array.from({ length: 56 }, (_, i) => {
        const k = i / 55;
        const angle = phase + k * turns * Math.PI * 2;
        const r = radius * (1 + Math.sin(k * 9 + wobble) * 0.08);
        return new Vector3(Math.cos(angle) * r, offset + (k - 0.5) * span, Math.sin(angle) * r).applyQuaternion(tilt);
      });
      curves.push(new CatmullRomCurve3(points));
    }
    return strands(curves, 0.017, random);
  }, []);

  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <PastaMaterial />
      </mesh>
      <SauceDabs seed={3} count={6} spread={TWIRL_R} height={TWIRL_H} />
    </group>
  );
}

// Loose strands falling from the forkful back into the bowl. Drawn straight down, one unit long,
// in their own group: the scene keeps them upright (gravity) and stretches them to reach the pasta in the bowl.
export function HangingStrands() {
  const geometry = useMemo(() => {
    const random = rng(41);
    const curves = Array.from({ length: 8 }, () => {
      const angle = random() * Math.PI * 2;
      const r = 0.06 + random() * 0.16;
      const sway = random() * 6;
      const end = 0.7 + random() * 0.3;
      return new CatmullRomCurve3(
        Array.from({ length: 14 }, (_, i) => {
          const k = i / 13;
          // Gathered under the fork, swaying a little, landing in a small loop on the pasta.
          return new Vector3(Math.cos(angle) * r * (1 - k * 0.3) + Math.sin(k * 5 + sway) * 0.03, -k * end, Math.sin(angle) * r * (1 - k * 0.3) + Math.cos(k * 4 + sway) * 0.03);
        }),
      );
    });
    return strands(curves, 0.017, random);
  }, []);
  return (
    <mesh geometry={geometry} castShadow>
      <PastaMaterial sway={0.01} />
    </mesh>
  );
}

// --- the long coil of spaghetti in the ingredient spiral (scene 2) ----------------------
// Built at full length rather than stretching the twirl, so the strands stay round.
export const SPRING_H = 3.1;
export const SPRING_R = 0.3;

export function SpaghettiSpring() {
  const geometry = useMemo(() => {
    const random = rng(31);
    const curves: CatmullRomCurve3[] = [];
    for (let s = 0; s < 16; s++) {
      const radius = SPRING_R * (0.7 + random() * 0.45);
      const turns = 5 + random() * 3;
      const phase = random() * Math.PI * 2;
      const span = SPRING_H * (0.82 + random() * 0.18);
      const offset = (random() - 0.5) * (SPRING_H - span);
      const tilt = new Quaternion().setFromEuler(new Euler((random() - 0.5) * 0.1, 0, (random() - 0.5) * 0.1));
      const wobble = random() * 10;
      curves.push(
        new CatmullRomCurve3(
          Array.from({ length: 120 }, (_, i) => {
            const k = i / 119;
            const angle = phase + k * turns * Math.PI * 2;
            const r = radius * (1 + Math.sin(k * 23 + wobble) * 0.1);
            return new Vector3(Math.cos(angle) * r, offset + (0.5 - k) * span, Math.sin(angle) * r).applyQuaternion(tilt);
          }),
        ),
      );
    }
    // A few strands trailing below, like the tail of the reference
    for (let s = 0; s < 6; s++) {
      const angle = random() * Math.PI * 2;
      const x = Math.cos(angle) * SPRING_R * 0.8;
      const z = Math.sin(angle) * SPRING_R * 0.8;
      const length = 0.4 + random() * 0.5;
      const sway = random() * 6;
      curves.push(
        new CatmullRomCurve3(
          Array.from({ length: 14 }, (_, i) => {
            const k = i / 13;
            return new Vector3(x * (1 - k * 0.5) + Math.sin(k * 4 + sway) * 0.05, -SPRING_H / 2 - k * length, z * (1 - k * 0.5) + Math.cos(k * 3 + sway) * 0.05);
          }),
        ),
      );
    }
    return strands(curves, 0.018, random);
  }, []);
  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <PastaMaterial sway={0.022} />
      </mesh>
      <SauceDabs seed={17} count={10} spread={SPRING_R} height={SPRING_H * 0.9} />
    </group>
  );
}

// Glossy beads of white sauce caught in the strands.
function SauceDabs({ seed, count, spread, height }: { seed: number; count: number; spread: number; height: number }) {
  const geometry = useMemo(() => {
    const random = rng(seed);
    return merge(
      Array.from({ length: count }, () => {
        const angle = random() * Math.PI * 2;
        const r = spread * (0.8 + random() * 0.25);
        const size = 0.035 + random() * 0.035;
        return place(new SphereGeometry(size, 14, 10), [Math.cos(angle) * r, (random() - 0.5) * height, Math.sin(angle) * r], [random(), random() * 3, 0], [1.4, 0.5, 1]);
      }),
    );
  }, [seed, count, spread, height]);
  return (
    <mesh geometry={geometry}>
      <meshPhysicalMaterial color="#fbf4e4" roughness={0.18} clearcoat={1} clearcoatRoughness={0.05} />
    </mesh>
  );
}

// --- the plated nest (scene 3) -------------------------------------------------------
// The nest is built once and shared: the scene measures its real surface so toppings rest on the strands.
let nestCache: BufferGeometry | null = null;
function nestGeometry() {
  if (nestCache) return nestCache;
  nestCache = buildNest();
  return nestCache;
}

const probe = new Raycaster();
const down = new Vector3(0, -1, 0);
// Height of the pasta's top surface at (x, z), in nest units: the highest strand under a small patch.
export function nestSurfaceY(x: number, z: number, patch = 0.05) {
  const mesh = new Mesh(nestGeometry());
  let top = -Infinity;
  for (const [dx, dz] of [[0, 0], [patch, 0], [-patch, 0], [0, patch], [0, -patch]]) {
    probe.set(new Vector3(x + dx, 2, z + dz), down);
    const hit = probe.intersectObject(mesh, false)[0];
    if (hit) top = Math.max(top, hit.point.y);
  }
  return Number.isFinite(top) ? top : null;
}

function buildNest() {
  const random = rng(21);
  const mound = (r: number) => 0.3 * Math.pow(Math.max(0, 1 - (r / 0.88) ** 2), 0.7) + 0.035;
  const curves = Array.from({ length: 38 }, (_, s) => {
    let angle = random() * Math.PI * 2;
    let r = 0.08 + random() * 0.72;
    const drift = (random() - 0.5) * 0.006;
    const layer = (s / 38) * 0.05;
    const points: Vector3[] = [];
    // Each strand swirls round the mound, drifting in and out, so the nest reads as twisted pasta.
    for (let i = 0; i < 70; i++) {
      angle += 0.11 + random() * 0.05;
      r = Math.min(0.86, Math.max(0.05, r + drift + Math.sin(i * 0.3 + s) * 0.008));
      points.push(new Vector3(Math.cos(angle) * r, mound(r) + layer + (random() - 0.5) * 0.02, Math.sin(angle) * r));
    }
    return new CatmullRomCurve3(points);
  });
  return strands(curves, 0.018, random);
}

export function SpaghettiNest() {
  const geometry = useMemo(() => nestGeometry(), []);
  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <PastaMaterial />
      </mesh>
      <SauceDabs seed={11} count={9} spread={0.5} height={0.25} />
    </group>
  );
}

// --- vegetables -------------------------------------------------------------------------
// A diced slice of bell pepper: a curved piece of the pepper wall, with real thickness.
export function PepperSlice({ color }: { color: string }) {
  const geometry = useMemo(() => {
    const shape = new Shape();
    const outer = 0.42;
    const inner = 0.395;
    shape.absarc(0, 0, outer, -0.26, 0.26, false);
    shape.absarc(0, 0, inner, 0.26, -0.26, true);
    const g = new ExtrudeGeometry(shape, { depth: 0.13, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2, curveSegments: 18 });
    g.center();
    return g;
  }, []);
  return (
    <mesh geometry={geometry} castShadow>
      <meshPhysicalMaterial color={color} roughness={0.2} clearcoat={1} clearcoatRoughness={0.08} />
    </mesh>
  );
}

const budGreens = ["#2f5f1c", "#3b7224", "#28541a", "#45802b"];

export function Broccoli() {
  const geometry = useMemo(() => {
    const random = rng(5);
    const parts: BufferGeometry[] = [];
    // Stalk and two side branches
    parts.push(tint(place(new CylinderGeometry(0.022, 0.034, 0.16, 10), [0, -0.07, 0], [0, 0, 0.08]), "#9cc463"));
    parts.push(tint(place(new CylinderGeometry(0.012, 0.016, 0.09, 8), [0.035, -0.0, 0], [0, 0, -0.7]), "#8fba57"));
    parts.push(tint(place(new CylinderGeometry(0.012, 0.016, 0.09, 8), [-0.035, -0.005, 0.01], [0.2, 0, 0.7]), "#8fba57"));
    // Three domes of tiny buds
    const domes: [number, number, number, number][] = [
      [0, 0.04, 0, 0.065],
      [0.06, 0.02, 0.01, 0.048],
      [-0.06, 0.02, 0.0, 0.05],
    ];
    domes.forEach(([cx, cy, cz, radius]) => {
      for (let i = 0; i < 46; i++) {
        const u = random();
        const v = random() * 0.55;
        const theta = u * Math.PI * 2;
        const phi = Math.acos(1 - v);
        const dir = new Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
        const p = dir.multiplyScalar(radius).add(new Vector3(cx, cy - radius * 0.35, cz));
        parts.push(tint(place(new IcosahedronGeometry(0.011 + random() * 0.006, 1), [p.x, p.y, p.z]), budGreens[i % budGreens.length]));
      }
    });
    return merge(parts);
  }, []);
  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial vertexColors roughness={0.82} />
    </mesh>
  );
}

const cornYellows = ["#f4c430", "#f7cf45", "#eeb922", "#f9d65c"];

export function Corn() {
  const geometry = useMemo(() => {
    const random = rng(9);
    return merge(
      Array.from({ length: 6 }, (_, i) =>
        tint(
          place(new SphereGeometry(0.03, 14, 10), [(i % 3) * 0.055 - 0.055 + (random() - 0.5) * 0.01, Math.floor(i / 3) * 0.05, (random() - 0.5) * 0.04], [random(), random() * 3, random()], [1, 1.15, 0.72]),
          cornYellows[i % cornYellows.length],
        ),
      ),
    );
  }, []);
  return (
    <mesh geometry={geometry} castShadow>
      <meshPhysicalMaterial vertexColors roughness={0.28} clearcoat={0.9} clearcoatRoughness={0.15} />
    </mesh>
  );
}

// A sliced button mushroom: pale flesh with the brown skin along the cap.
export function MushroomSlice() {
  const { flesh, skin } = useMemo(() => {
    const outline = new Shape();
    outline.moveTo(-0.035, -0.11);
    outline.lineTo(-0.032, -0.02);
    outline.absellipse(0, -0.02, 0.115, 0.1, Math.PI, 0, true, 0);
    outline.lineTo(0.032, -0.02);
    outline.lineTo(0.035, -0.11);
    outline.lineTo(-0.035, -0.11);
    const fleshGeometry = new ExtrudeGeometry(outline, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 24 });
    const band = new Shape();
    band.absellipse(0, -0.02, 0.122, 0.107, Math.PI, 0, true, 0);
    band.absellipse(0, -0.02, 0.112, 0.097, 0, Math.PI, false, 0);
    const skinGeometry = new ExtrudeGeometry(band, { depth: 0.026, bevelEnabled: false, curveSegments: 24 });
    fleshGeometry.translate(0, 0.04, -0.01);
    skinGeometry.translate(0, 0.04, -0.013);
    return { flesh: fleshGeometry, skin: skinGeometry };
  }, []);
  return (
    <group>
      <mesh geometry={flesh} castShadow>
        <meshStandardMaterial color="#ece1cb" roughness={0.7} />
      </mesh>
      <mesh geometry={skin}>
        <meshStandardMaterial color="#8a6646" roughness={0.6} />
      </mesh>
    </group>
  );
}

export function Garlic() {
  const geometry = useMemo(() => {
    const random = rng(13);
    const parts: BufferGeometry[] = [tint(place(new SphereGeometry(0.06, 18, 14), [0, 0, 0], [0, 0, 0.3], [0.62, 1, 0.5]), "#f2e8d6")];
    parts.push(tint(place(new CylinderGeometry(0.002, 0.012, 0.04, 8), [0.012, 0.072, 0], [0, 0, 0.3]), "#d9c7a6"));
    // Finely minced bits
    for (let i = 0; i < 9; i++) {
      parts.push(tint(place(new IcosahedronGeometry(0.009 + random() * 0.006, 0), [(random() - 0.5) * 0.22, (random() - 0.5) * 0.2, (random() - 0.5) * 0.14], [random() * 3, random() * 3, 0], [1, 0.7, 1.2]), "#efe3c2"));
    }
    return merge(parts);
  }, []);
  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial vertexColors roughness={0.5} />
    </mesh>
  );
}

// --- seasoning -------------------------------------------------------------------------------
type Grain = "flake" | "grain" | "crystal";

// A pinch of seasoning: irregular flakes (chilli, oregano) or grains (pepper, salt), merged into one mesh.
export function Seasoning({ colors, kind, count = 60, seed = 1 }: { colors: string[]; kind: Grain[]; count?: number; seed?: number }) {
  const geometry = useMemo(() => {
    const random = rng(seed);
    return merge(
      Array.from({ length: count }, (_, i) => {
        const type = kind[i % kind.length];
        let g: BufferGeometry;
        if (type === "flake") {
          const tri = new Shape();
          tri.moveTo(0, 0);
          tri.lineTo(0.02 + random() * 0.02, random() * 0.01);
          tri.lineTo(random() * 0.02, 0.015 + random() * 0.015);
          g = new ShapeGeometry(tri);
        } else if (type === "crystal") {
          g = new IcosahedronGeometry(0.0055, 0);
        } else {
          g = new IcosahedronGeometry(0.005 + random() * 0.004, 0);
        }
        const position: [number, number, number] = [(random() - 0.5) * 0.3, (random() - 0.5) * 0.3, (random() - 0.5) * 0.3];
        return tint(place(g, position, [random() * 6, random() * 6, random() * 6]), colors[i % colors.length]);
      }),
    );
  }, [colors, kind, count, seed]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial vertexColors roughness={0.75} side={DoubleSide} />
    </mesh>
  );
}

// --- tableware -----------------------------------------------------------------------------
// Glazed white porcelain pasta bowl with a fine brand-green line under the rim. Sizes in bowl units.
export const BOWL = { rimR: 1.0, rimY: 0.63, floorY: 0.1 };
const bowlProfile = [
  [0, 0.02],
  [0.4, 0],
  [0.44, 0.03],
  [0.47, 0.065],
  [0.62, 0.12],
  [0.85, 0.28],
  [0.98, 0.46],
  [1.04, 0.58],
  [1.065, 0.625],
  [1.05, 0.64],
  [1.0, 0.63],
  [0.95, 0.52],
  [0.82, 0.33],
  [0.6, 0.18],
  [0.3, 0.11],
  [0, 0.1],
].map(([x, y]) => new Vector2(x, y));

export function Bowl() {
  return (
    <group>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[bowlProfile, 128]} />
        <meshPhysicalMaterial color="#fbfaf6" roughness={0.14} clearcoat={1} clearcoatRoughness={0.04} side={DoubleSide} />
      </mesh>
      <mesh position-y={0.585} rotation-x={Math.PI / 2}>
        <torusGeometry args={[1.042, 0.006, 8, 160]} />
        <meshStandardMaterial color="#64bc1f" roughness={0.35} />
      </mesh>
    </group>
  );
}

// The white sauce in the bowl. Its surface flows: noise warped by more noise (the "domain warping" of
// the liquid-shape-distortions reference), with normals rebuilt each frame so the light rolls across it.
export function SauceSurface({ radius = 0.72 }: { radius?: number }) {
  const geometry = useMemo(() => {
    const g = new RingGeometry(0, radius, 96, 18);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [radius]);
  const onBeforeCompile = useMemo(
    () => (shader: Shader) => {
      shader.uniforms.uTime = liquidTime;
      const height = `
        float sauceHeight(vec2 p) {
          vec2 warp = vec2(snoise(vec3(p * 1.7, uTime * 0.12)), snoise(vec3(p * 1.7 + 5.2, uTime * 0.12)));
          return snoise(vec3(p * 3.2 + warp * 0.9, uTime * 0.22)) * 0.018;
        }`;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${NOISE}\n${height}`)
        .replace(
          "#include <beginnormal_vertex>",
          `float e = 0.02;
          float hx = sauceHeight(position.xz + vec2(e, 0.0)) - sauceHeight(position.xz - vec2(e, 0.0));
          float hz = sauceHeight(position.xz + vec2(0.0, e)) - sauceHeight(position.xz - vec2(0.0, e));
          vec3 objectNormal = normalize(vec3(-hx / (2.0 * e), 1.0, -hz / (2.0 * e)));`,
        )
        .replace("#include <begin_vertex>", "vec3 transformed = position; transformed.y += sauceHeight(position.xz);");
    },
    [],
  );
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshPhysicalMaterial color="#f6ecd6" roughness={0.2} clearcoat={1} clearcoatRoughness={0.05} onBeforeCompile={onBeforeCompile} customProgramCacheKey={() => "sauce"} />
    </mesh>
  );
}

// Soft, uneven puffs for steam, drawn once on a canvas.
function steamTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const random = rng(77);
  for (let i = 0; i < 26; i++) {
    const x = size / 2 + (random() - 0.5) * 46;
    const y = size / 2 + (random() - 0.5) * 80;
    const r = 10 + random() * 30;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.18)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  return new CanvasTexture(canvas);
}

const WISPS = 12;

// Steam curling up out of the bowl. `strength` (0 to 1) is set by the scene.
export function Steam({ strength }: { strength: { current: number } }) {
  const materials = useMemo(() => {
    const map = steamTexture();
    return Array.from({ length: WISPS }, () => new SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 }));
  }, []);
  const wisps = useRef<(Sprite | null)[]>([]);
  const seeds = useMemo(() => {
    const random = rng(91);
    return Array.from({ length: WISPS }, () => ({ angle: random() * Math.PI * 2, offset: random(), radius: 0.15 + random() * 0.45 }));
  }, []);
  useFrame(() => {
    const t = liquidTime.value;
    wisps.current.forEach((wisp, i) => {
      if (!wisp) return;
      const { angle, offset, radius } = seeds[i];
      const life = (t / 3.6 + offset) % 1;
      // Rise, widen and drift, swaying on a slow sine the way warm air does.
      wisp.position.set(Math.cos(angle) * radius + Math.sin(t * 1.1 + i) * 0.12 * life, 0.65 + life * 1.5, Math.sin(angle) * radius);
      wisp.scale.setScalar(0.35 + life * 0.9);
      materials[i].opacity = Math.sin(life * Math.PI) * 0.55 * strength.current;
      materials[i].rotation = i + life * 0.9;
    });
  });
  return (
    <group>
      {materials.map((material, i) => (
        <sprite
          key={i}
          ref={(sprite) => {
            wisps.current[i] = sprite;
          }}
          material={material}
        />
      ))}
    </group>
  );
}

// One bamboo chopstick: tip at the origin, running up the +y axis, tapering to the tip,
// with a fine brand-green band near the top. Length in bowl units.
export const CHOPSTICK_LENGTH = 2.3;
export function Chopstick() {
  const geometry = useMemo(() => {
    const g = new CylinderGeometry(0.022, 0.009, CHOPSTICK_LENGTH, 14, 1);
    g.translate(0, CHOPSTICK_LENGTH / 2, 0);
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={geometry} castShadow>
        <meshPhysicalMaterial color="#d8b582" roughness={0.5} clearcoat={0.35} clearcoatRoughness={0.4} />
      </mesh>
      <mesh position-y={CHOPSTICK_LENGTH * 0.8}>
        <cylinderGeometry args={[0.0215, 0.0212, 0.06, 14]} />
        <meshStandardMaterial color="#3d7a16" roughness={0.35} />
      </mesh>
    </group>
  );
}

// A stainless steel table fork, drawn flat and extruded. Origin is the middle of the tines (where the twirl sits).
export function Fork() {
  const geometry = useMemo(() => {
    const s = new Shape();
    const tineW = 0.018;
    const gap = (0.2 - tineW * 4) / 3;
    s.moveTo(-0.1, -0.42);
    // Four tines with gaps between them
    for (let t = 0; t < 4; t++) {
      const x0 = -0.1 + t * (tineW + gap);
      s.lineTo(x0, -0.42);
      s.lineTo(x0 + tineW * 0.5, -0.45);
      s.lineTo(x0 + tineW, -0.42);
      if (t < 3) {
        s.lineTo(x0 + tineW, 0.18);
        s.quadraticCurveTo(x0 + tineW + gap / 2, 0.15, x0 + tineW + gap, 0.18);
        s.lineTo(x0 + tineW + gap, -0.42);
      }
    }
    // Shoulders, neck and the long handle
    s.lineTo(0.1, 0.32);
    s.quadraticCurveTo(0.1, 0.46, 0.028, 0.56);
    s.lineTo(0.034, 1.4);
    s.quadraticCurveTo(0.075, 2.3, 0.06, 2.55);
    s.quadraticCurveTo(0, 2.68, -0.06, 2.55);
    s.quadraticCurveTo(-0.075, 2.3, -0.034, 1.4);
    s.lineTo(-0.028, 0.56);
    s.quadraticCurveTo(-0.1, 0.46, -0.1, 0.32);
    s.lineTo(-0.1, -0.42);
    const g = new ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 3, curveSegments: 16 });
    g.translate(0, 0, -0.011);
    return g;
  }, []);
  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial color="#f2f4f6" metalness={0.9} roughness={0.3} envMapIntensity={1.6} />
    </mesh>
  );
}

export function SauceBlob() {
  return (
    <mesh scale={[1.3, 0.55, 1.05]} castShadow>
      <sphereGeometry args={[0.1, 24, 16]} />
      <meshPhysicalMaterial color="#faf3e2" roughness={0.16} clearcoat={1} clearcoatRoughness={0.04} />
    </mesh>
  );
}
