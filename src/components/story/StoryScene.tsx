"use client";

// The 3D half of the taste story. One bowl of white sauce spaghetti carries all three scenes:
//   1  the full bowl, toppings resting on the pasta, chopsticks gently lifting a few strands, steam rising
//   2  the pasta rises out of the bowl as a long coil, its ingredients circling it
//   3  the coil sinks back, the ingredients drop in and settle, the chopsticks come to rest across the rim
// Scroll drives the numbers on `progress`; this file only reads them, every frame, without React re-renders.
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Euler, Group, MathUtils, Quaternion, Vector3 } from "three";
import {
  Bowl,
  Broccoli,
  Corn,
  Chopstick,
  Garlic,
  nestSurfaceY,
  HangingStrands,
  liquidTime,
  MushroomSlice,
  PepperSlice,
  SauceBlob,
  SauceSurface,
  Seasoning,
  SPRING_H,
  SPRING_R,
  SpaghettiNest,
  SpaghettiSpring,
  Steam,
} from "./food";

export type StoryProgress = { intro: number; explode: number; labels: number; assemble: number };
// Where the words end on screen (px from the top of the section), so the 3D on phones starts below them.
export type StoryLayout = { tossBottom: number; welcomeBottom: number; servedBottom: number; servedFootTop: number };
export type LabelRefs = { box: HTMLDivElement | null; line: SVGLineElement | null; dot: SVGCircleElement | null }[];

type Kind = "garlic" | "pepperR" | "pepperY" | "pepperG" | "broccoli" | "corn" | "mushroom" | "sauce" | "chilli" | "herbs" | "pepper";

type Piece = {
  kind: Kind;
  twirl?: [number, number]; // scene 1: [angle, height] on the outside of the twirl. Missing = hidden in scene 1.
  plate: [number, number, number]; // scene 3: [x, unused, z] on the pasta in the bowl (nest units)
  plateScale?: [number, number, number];
};

// Top to bottom of the spiral.
const pieces: Piece[] = [
  { kind: "garlic", twirl: [0.4, 0.28], plate: [0.42, 0.36, -0.28] },
  { kind: "pepperR", twirl: [1.6, 0.12], plate: [-0.35, 0.4, 0.2] },
  { kind: "herbs", plate: [0, 0.42, 0], plateScale: [4.5, 0.2, 4] },
  { kind: "broccoli", twirl: [-0.5, 0.05], plate: [0.05, 0.42, 0.42] },
  { kind: "sauce", twirl: [0.9, 0.33], plate: [-0.1, 0.38, -0.05] },
  { kind: "corn", twirl: [2.4, -0.08], plate: [0.5, 0.36, 0.2] },
  { kind: "chilli", plate: [0.05, 0.43, 0.05], plateScale: [4, 0.2, 4] },
  { kind: "pepperY", twirl: [-1.2, -0.2], plate: [0.3, 0.4, 0.5] },
  { kind: "mushroom", twirl: [0.1, -0.25], plate: [-0.5, 0.36, -0.2] },
  { kind: "pepper", plate: [-0.05, 0.44, 0.1], plateScale: [4.5, 0.2, 4] },
  { kind: "broccoli", twirl: [1.2, -0.3], plate: [-0.6, 0.32, 0.35] },
  { kind: "pepperG", twirl: [-0.2, 0.2], plate: [0.15, 0.42, -0.45] },
  { kind: "mushroom", twirl: [2.0, 0.25], plate: [0.62, 0.34, -0.05] },
  { kind: "corn", twirl: [-0.9, 0.3], plate: [-0.25, 0.42, -0.45] },
];

// What each label in content.story.ingredients points at. -1 is the spaghetti itself.
export const LABEL_ANCHORS = [-1, 4, 0, 1, 3, 5, 8, 6, 9];

// How large each scene shows the food.
const SIZE = { held: 1.5, heldNarrow: 2.1, spiral: 1.45, served: 1.3 };
const FLAT = new Set<Kind>(["mushroom", "pepperR", "pepperY", "pepperG"]);
// How far each piece's centre sits above the pasta it rests on (piece units): half its resting thickness,
// minus a little so it nestles into the strands instead of balancing on top.
const REST_LIFT: Record<Kind, number> = {
  pepperR: 0.012,
  pepperY: 0.012,
  pepperG: 0.012,
  mushroom: 0.008,
  corn: 0.018,
  broccoli: 0.035,
  garlic: 0.025,
  sauce: 0.0,
  chilli: 0.0,
  herbs: 0.0,
  pepper: 0.0,
};
// How the pasta nest sits in the bowl: lifted off the floor, narrowed to the walls, heaped up.
const NEST = { y: 0.14, wide: 0.8, tall: 1.35 };
// Height of the nest's surface at a point (nest units), matching SpaghettiNest's mound.
const nestTop = (x: number, z: number, fill: number) => {
  const r = Math.hypot(x, z);
  return NEST.y + NEST.tall * fill * (0.3 * Math.pow(Math.max(0, 1 - (r / 0.88) ** 2), 0.7) + 0.085);
};
// Chopsticks, in bowl units. Scene 1: tips dipped into the pasta, upper ends leaning out over the back rim.
// Scene 3: laid side by side across the bowl, resting on the rim, clear of the heaped pasta.
const CHOP_TIP = new Vector3(-0.05, 0, 0.15);
const CHOP_LEAN = [new Vector3(1.0, 1.35, -0.75), new Vector3(1.12, 1.3, -0.58)];
// When the words sit above the bowl (phones, tablets), the chopsticks lean flatter so they stay out of the text.
const CHOP_LEAN_LOW = [new Vector3(1.2, 0.62, -0.62), new Vector3(1.28, 0.56, -0.45)];
const CHOP_REST = [
  { tip: new Vector3(-1.12, 0.66, -0.47), along: new Vector3(1, 0.0, -0.04) },
  { tip: new Vector3(-1.08, 0.66, -0.61), along: new Vector3(1, 0.0, 0.02) },
];
const UP = new Vector3(0, 1, 0);
// The served bowl is heaped a little above the rim.
const SERVED_FILL = 1.35;

// --- helpers ----------------------------------------------------------------
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};
// Each piece starts a little after the one above it.
const stagger = (p: number, i: number, n: number, spread = 0.4) => ease((p - (i / n) * spread) / (1 - spread));

function Ingredient({ kind }: { kind: Kind }) {
  switch (kind) {
    case "pepperR":
      return <PepperSlice color="#c92a1b" />;
    case "pepperY":
      return <PepperSlice color="#f0b21a" />;
    case "pepperG":
      return <PepperSlice color="#3d7f22" />;
    case "broccoli":
      return <Broccoli />;
    case "corn":
      return <Corn />;
    case "mushroom":
      return <MushroomSlice />;
    case "garlic":
      return <Garlic />;
    case "sauce":
      return <SauceBlob />;
    case "chilli":
      return <Seasoning seed={4} colors={CHILLI} kind={["flake", "flake", "grain"]} />;
    case "herbs":
      return <Seasoning seed={6} colors={HERBS} kind={["flake"]} />;
    case "pepper":
      return <Seasoning seed={8} count={80} colors={PEPPER} kind={["grain", "grain", "crystal"]} />;
  }
}

const CHILLI = ["#b3231a", "#d2401f", "#efd27a"];
const HERBS = ["#4c6b22", "#5f7f2c", "#3f5a1b"];
const PEPPER = ["#2a2018", "#3a2c20", "#f4f1ea"];

// --- the scene -------------------------------------------------------------------
const tmp = {
  a: new Vector3(),
  b: new Vector3(),
  c: new Vector3(),
  qa: new Quaternion(),
  qb: new Quaternion(),
  qc: new Quaternion(),
  e: new Euler(),
  spin: new Quaternion(),
  axisY: new Vector3(0, 1, 0),
  scale: new Vector3(),
  d: new Vector3(),
  e2: new Vector3(),
  e3: new Vector3(),
};

export default function StoryScene({
  progress,
  labels,
  layout,
}: {
  progress: React.RefObject<StoryProgress>;
  labels: React.RefObject<LabelRefs>;
  layout: React.RefObject<StoryLayout>;
}) {
  const root = useRef<Group>(null);
  const spring = useRef<Group>(null);
  const nest = useRef<Group>(null);
  const refs = useRef<(Group | null)[]>([]);
  const world = useMemo(() => pieces.map(() => new Vector3()), []);
  const pastaAnchor = useMemo(() => new Vector3(), []);
  const clock = useRef(0);
  const wideQuery = useMemo(() => window.matchMedia("(min-width: 1024px)"), []);
  const bowl = useRef<Group>(null);
  const hanging = useRef<Group>(null);
  const steam = useRef(0);
  const sticks = useRef<(Group | null)[]>([]);
  // Measured once: where the top of the pasta is under each topping, and under the chopstick tips (nest units).
  const surface = useMemo(
    () =>
      pieces.map((piece) => {
        const [px, , pz] = piece.plate;
        return nestSurfaceY(px, pz) ?? nestTop(px, pz, 1) - NEST.y;
      }),
    [],
  );
  const tipSurface = useMemo(() => NEST.y + NEST.tall * SERVED_FILL * (nestSurfaceY(CHOP_TIP.x / NEST.wide, CHOP_TIP.z / NEST.wide) ?? 0.4), []);
  const stickTurns = useMemo(
    () => ({
      lean: CHOP_LEAN.map((top) => new Quaternion().setFromUnitVectors(UP, top.clone().sub(CHOP_TIP).normalize())),
      leanLow: CHOP_LEAN_LOW.map((top) => new Quaternion().setFromUnitVectors(UP, top.clone().sub(CHOP_TIP).normalize())),
      rest: CHOP_REST.map(({ along }) => new Quaternion().setFromUnitVectors(UP, along.clone().normalize())),
    }),
    [],
  );

  useFrame((state, delta) => {
    clock.current += Math.min(delta, 0.1);
    const time = clock.current;
    liquidTime.value = time;
    const { intro, explode, labels: labelsIn, assemble } = progress.current;
    const { width, height } = state.size;
    const aspect = width / height;
    // "Wide" follows the page layout exactly: the same media query the CSS uses (it counts the scrollbar,
    // which the canvas width does not), so the 3D and the words always agree on side-by-side or stacked.
    const wide = wideQuery.matches;
    // A portrait camera sees little width: scale to fit it. Positions below are in world units, divided by k.
    const k = wide ? 1 : MathUtils.clamp(aspect / 1.25, 0.35, 1);
    root.current?.scale.setScalar(k);
    const halfH = Math.tan((17.5 * Math.PI) / 180) * 7.5;
    const halfW = halfH * aspect;
    const toWorld = (px: number) => ((height / 2 - px) / (height / 2)) * halfH;
    const floor = -halfH + 0.05;
    const e = ease(explode);
    const a = ease(assemble);

    // Camera: a slow dolly between scenes (pull back for the spiral, lean in over the bowl at the end).
    const cam = state.camera;
    // In scene 1 the camera sits higher, looking down into the bowl so the pasta and toppings show.
    const above = (1 - e) * (1 - a);
    // The last scene keeps the camera still, so the measured space for the bowl stays exact.
    const lean = 0;
    cam.position.set(0, 0.9 + lean * 0.3 + above * 1.7, 7.5 + e * 0.35 - lean * 0.6 - above * 0.3);
    cam.lookAt(0, -lean * 0.3 - above * 0.35, 0);

    // Scene 1: the bowl centred in the green half (right on wide screens, below the words on phones), sliding in.
    const slide = (1 - intro) * (wide ? 4 : 2 / k);
    let b1: Vector3;
    let bs1: number;
    if (wide) {
      bs1 = Math.min(1.3, (halfW * 0.6) / 2.13);
      b1 = new Vector3(halfW * 0.5 + slide, -1.2, 0);
    } else {
      // Phones: as wide as fits, but short enough to leave the chopsticks room below the words.
      const tossTop = Math.min(-0.4, toWorld(layout.current.tossBottom + 14));
      const room = Math.max(0.8, tossTop - floor);
      const world = Math.min((2 * halfW * 0.78) / 2.13, room / 1.45);
      bs1 = world / k;
      b1 = new Vector3(slide, (floor + 0.04 + (room - world * 1.45) * 0.12) / k, 0);
    }

    // Scene 2: the spiral. Wide screens leave the left for the welcome text.
    // On phones the spiral fills the space between the welcome text and the bowl at the bottom.
    const welcomeTop = Math.min(-0.3, toWorld(layout.current.welcomeBottom + 18));
    const spiralFloor = floor + 0.5;
    const narrowH = Math.max(0.7, welcomeTop - spiralFloor);
    const centre = wide ? new Vector3(1.3, -0.15, 0) : new Vector3(0, (spiralFloor + narrowH / 2) / k, 0);
    const spiralH = (wide ? 2.9 : narrowH) / k;
    const spiralR = wide ? 1.02 : 0.95;
    const q2Pasta = new Quaternion().setFromAxisAngle(tmp.axisY, time * 0.35);

    // The bowl in each scene: [position, size].
    const b2 = new Vector3(centre.x, centre.y - spiralH / 2 - (wide ? 0.55 : 0.4 / k), 0);
    // Served: the bowl fits in the measured space between the "What we do" cards and the heading above the button.
    const servedTop = toWorld(layout.current.servedBottom + 14);
    const servedBottom = toWorld(layout.current.servedFootTop - 12);
    const servedSpace = Math.max(0.4, servedTop - servedBottom);
    const servedWorld = Math.min(servedSpace / 0.95, (2 * halfW * (wide ? 0.42 : 0.8)) / 2.13);
    const bs3 = servedWorld / k;
    const b3 = new Vector3(0, (servedBottom + (servedSpace - servedWorld * 0.88) / 2) / k, 0);
    const bs = [bs1, wide ? 1.0 : 1.15, bs3];
    const bowlPos = tmp.d.copy(b1).lerp(b2, e).lerp(b3, a);
    const bowlSize = MathUtils.lerp(MathUtils.lerp(bs[0], bs[1], e), bs[2], a);
    if (bowl.current) {
      bowl.current.position.copy(bowlPos);
      bowl.current.scale.setScalar(bowlSize);
    }
    // Served heaped, part of it lifted out for the spiral, then heaped again.
    const fill = MathUtils.lerp(MathUtils.lerp(SERVED_FILL, 0.5, e), SERVED_FILL, ease((assemble - 0.3) / 0.6));
    nest.current?.scale.set(NEST.wide, Math.max(0.0001, NEST.tall * fill), NEST.wide);
    // Steam: over the hot bowl, quiet while the coil is in the air, back when it is served.
    steam.current = (1 - e) * 0.9 + a * 0.6;

    // --- chopsticks: dipped in the pasta lifting a few strands, away during the spiral, then resting across the rim
    // A slow, unhurried lift and lower, as if someone is about to take a bite.
    const lift = (Math.sin(time * 0.8 - Math.PI / 2) * 0.5 + 0.5) * 0.22;
    const tip1 = tmp.a.copy(CHOP_TIP).setY(tipSurface - 0.04 + lift).multiplyScalar(bs[0]).add(b1);
    const land = ease((assemble - 0.55) / 0.45);
    sticks.current.forEach((stick, n) => {
      if (!stick) return;
      // The two tips nearly touch; the upper ends spread apart.
      const start = tmp.b.copy(tip1).add(tmp.c.set(0, 0, (n - 0.5) * 0.02 * bs[0]));
      const away = tmp.c.copy(start).add(tmp.e2.set(1.2, 3.2, -0.4));
      const rest = tmp.e3.copy(CHOP_REST[n].tip).multiplyScalar(bs[2]).add(b3);
      stick.position.copy(start).lerp(away, e).lerp(rest, land);
      stick.quaternion.copy((wide ? stickTurns.lean : stickTurns.leanLow)[n]).slerp(stickTurns.rest[n], land);
      stick.scale.setScalar(Math.max(0.0001, MathUtils.lerp(bs[0] * (1 - e), bs[2], land)));
    });

    // --- the strands the chopsticks lift: hanging from the tips down to the pasta, fading as the spiral begins
    if (hanging.current) {
      const pastaY = b1.y + tipSurface * bs[0];
      const drop = Math.max(0.02, tip1.y - pastaY + 0.05 * bs[0]);
      const fade = 1 - ease(explode / 0.3);
      hanging.current.position.copy(tip1);
      hanging.current.scale.set(Math.max(0.0001, bs[0] * 0.55 * fade), Math.max(0.0001, drop * fade), Math.max(0.0001, bs[0] * 0.55 * fade));
    }

    // --- the spaghetti coil: rises out of the bowl for the spiral, then sinks back in
    if (spring.current) {
      const unit = spiralH / SPRING_H;
      const grow = ease((explode - 0.1) / 0.7);
      const sink = 1 - ease((assemble - 0.3) / 0.5);
      const into = tmp.c.set(0, 0.55, 0).multiplyScalar(bs[2]).add(b3);
      spring.current.position.copy(centre).lerp(into, a);
      // Rising: it starts low, down in the bowl, and lifts as it grows.
      spring.current.position.y -= (1 - grow) * spiralH * 0.45;
      spring.current.quaternion.copy(q2Pasta);
      // Width comes in quickly as it starts to grow, so it never shows as a flat disc.
      const girth = unit * sink * Math.min(1, grow * 5);
      spring.current.scale.set(girth, Math.max(0.0001, unit * grow * sink), girth);
      if (girth < 0.001) spring.current.scale.setScalar(0.0001);
      // The spaghetti's label points at the right-hand edge of the coil, a little above half way.
      pastaAnchor.set(SPRING_R, 0.25, 0).multiply(spring.current.scale).applyQuaternion(spring.current.quaternion).add(spring.current.position).multiplyScalar(k);
    }

    // --- the ingredients: resting on the pasta, rising into the spiral, settling back into the bowl
    const restOn = (i: number, at: Vector3, size: number, out: Vector3) => {
      const [px, , pz] = pieces[i].plate;
      const restY = NEST.y + NEST.tall * SERVED_FILL * surface[i];
      out.set(px * NEST.wide, restY, pz * NEST.wide).multiplyScalar(size).add(at);
      out.y += REST_LIFT[pieces[i].kind] * SIZE.served * (size / bs[2]);
      return out;
    };
    const servedScale = (i: number, size: number, out: Vector3) => {
      const k1 = SIZE.served * (size / bs[2]);
      const flat = pieces[i].plateScale;
      return flat ? out.set(flat[0] * 0.45 * k1, 0.12 * k1, flat[2] * 0.45 * k1) : out.setScalar(k1);
    };
    pieces.forEach((piece, i) => {
      const group = refs.current[i];
      if (!group) return;
      const pe = stagger(explode, pieces.length - 1 - i, pieces.length);
      const pa = stagger(assemble, pieces.length - 1 - i, pieces.length, 0.5);

      // Slices lie flat on the pasta; florets tip onto their side; the rest keep their natural way up.
      const resting =
        piece.kind === "mushroom"
          ? tmp.qc.setFromEuler(tmp.e.set(-Math.PI / 2, 0, i * 1.3))
          : FLAT.has(piece.kind)
            ? tmp.qc.setFromEuler(tmp.e.set(0, i * 1.3, Math.PI / 2))
            : piece.kind === "broccoli"
              ? tmp.qc.setFromEuler(tmp.e.set(1.15, i * 1.3, 0.2))
              : tmp.qc.setFromAxisAngle(tmp.axisY, i * 1.3);

      // Pose 1 and 3: resting on the pasta (scene 1's bowl, then the served bowl)
      const p1 = restOn(i, b1, bs[0], tmp.a);
      const p3 = restOn(i, b3, bs[2], tmp.e3);
      // Pose 2: circling the coil, each bobbing on its own slow beat
      const angle = i * 1.15 + time * 0.35;
      const r = spiralR * (0.85 + 0.15 * Math.sin(i * 2.3));
      const p2 = tmp.b.set(
        centre.x + Math.cos(angle) * r,
        centre.y + spiralH / 2 - (i / (pieces.length - 1)) * spiralH + Math.sin(time * 1.3 + i * 1.7) * 0.04,
        Math.sin(angle) * r,
      );
      const q2 = tmp.qb.setFromEuler(tmp.e.set(time * 0.5 + i, time * 0.4 + i * 2, i * 0.7));

      group.position.copy(p1).lerp(p2, pe).lerp(p3, pa);
      // Lifting off: a little upward drift as each piece leaves the bowl. Landing: a short arc and a damped bounce.
      const landing = clamp01((pa - 0.72) / 0.28);
      group.position.y +=
        Math.sin(pe * Math.PI) * 0.25 * (1 - pa) +
        Math.sin(Math.min(pa / 0.72, 1) * Math.PI) * 0.35 +
        (pa > 0.72 ? Math.exp(-4 * landing) * Math.sin(landing * Math.PI * 3) * 0.09 * (1 - landing) : 0);
      group.quaternion.copy(resting).slerp(q2, pe * (1 - pa));
      const s1 = servedScale(i, bs[0], tmp.scale);
      const s3 = servedScale(i, bs[2], tmp.e2);
      group.scale.copy(s1).lerp(tmp.c.setScalar(SIZE.spiral), pe).lerp(s3, pa);
      world[i].copy(group.position).multiplyScalar(k);
    });

    // --- labels: a line grows from each ingredient out to its name
    const boxes = labels.current;
    const spiralX = (tmp.a.copy(centre).multiplyScalar(k).project(cam).x + 1) * 0.5 * width;
    const placed = LABEL_ANCHORS.map((anchor, j) => {
      const v = tmp.a.copy(anchor < 0 ? pastaAnchor : world[anchor]).project(cam);
      const x = (v.x + 1) * 0.5 * width;
      const y = (1 - v.y) * 0.5 * height;
      return { j, x, y, labelY: y, left: x < spiralX };
    });
    // Keep labels on the same side at least a line apart, so names never sit on top of each other.
    const GAP = wide ? 32 : 24;
    for (const side of [true, false]) {
      const column = placed.filter((item) => item.left === side).sort((p, q) => p.y - q.y);
      for (let n = 1; n < column.length; n++) column[n].labelY = Math.max(column[n].labelY, column[n - 1].labelY + GAP);
    }
    placed.forEach(({ j, x, y, labelY, left }) => {
      const label = boxes[j];
      if (!label?.box || !label.line || !label.dot) return;
      const reach = wide ? Math.min(200, width * 0.11) : width * 0.1;
      const shown = clamp01(labelsIn * (1 + LABEL_ANCHORS.length * 0.1) - j * 0.1);
      const room = label.box.offsetWidth + 8;
      // On wide screens the welcome text owns the left 44%, so left-hand labels stop short of it.
      const leftLimit = wide ? width * 0.44 + room : room;
      const endX = left ? Math.max(leftLimit, x - reach * shown) : Math.min(width - room, x + reach * shown);
      const startX = x + (left ? -12 : 12);
      const endY = y + (labelY - y) * shown;
      label.line.setAttribute("x1", `${startX}`);
      label.line.setAttribute("y1", `${y}`);
      label.line.setAttribute("x2", `${endX}`);
      label.line.setAttribute("y2", `${endY}`);
      label.line.style.opacity = `${shown > 0.01 ? 1 : 0}`;
      label.dot.setAttribute("cx", `${startX}`);
      label.dot.setAttribute("cy", `${y}`);
      label.dot.style.opacity = `${shown > 0.01 ? 1 : 0}`;
      label.box.style.transform = `translate(${endX}px, ${endY}px) translate(${left ? "-100%" : "0"}, -100%)`;
      label.box.style.opacity = `${ease((shown - 0.6) / 0.4)}`;
      label.box.style.textAlign = left ? "right" : "left";
    });
  });

  return (
    <group ref={root}>
      {/* The bowl travels through all three scenes, with its sauce, its pasta and its steam. */}
      <group ref={bowl}>
        <Bowl />
        <group position-y={0.19}>
          <SauceSurface radius={0.64} />
        </group>
        <group ref={nest} position-y={NEST.y}>
          <SpaghettiNest />
        </group>
        <Steam strength={steam} />
      </group>
      {[0, 1].map((n) => (
        <group
          key={n}
          ref={(group) => {
            sticks.current[n] = group;
          }}
          scale={0.0001}
        >
          <Chopstick />
        </group>
      ))}
      <group ref={hanging} scale={0.0001}>
        <HangingStrands />
      </group>
      <group ref={spring} scale={0.0001}>
        <SpaghettiSpring />
      </group>
      {pieces.map((piece, i) => (
        <group
          key={i}
          ref={(group) => {
            refs.current[i] = group;
          }}
          scale={0.0001}
        >
          <Ingredient kind={piece.kind} />
        </group>
      ))}
    </group>
  );
}
