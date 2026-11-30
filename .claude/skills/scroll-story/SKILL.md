---
name: scroll-story
description: Use when building or changing scroll-driven, pinned storytelling sections on the Abis Greens site (the "taste story": hero dish, ingredient ballet, plated masterpiece), or any GSAP ScrollTrigger + React Three Fiber animation. Covers the techniques taken from GSAP, React Three Fiber, Motion and the drip-and-garlic reference, and how they are wired together here.
---

# Scroll stories: GSAP + React Three Fiber

## Reference sources (local copies)

All in `C:\Users\Akshat Mishra\web flow\reference\`:

- `GSAP/` (greensock/GSAP, source in `src/`): `ScrollTrigger.js`, `SplitText.js`, `DrawSVGPlugin.js`. Since GSAP 3.13 every plugin is free and ships in the `gsap` npm package (installed: 3.15).
- `react-three-fiber/docs/` (pmndrs/react-three-fiber): read `advanced/pitfalls.mdx` and `advanced/scaling-performance.mdx`.
- `motion/` (motiondivision/motion): `useScroll` + `useTransform` do the same job as ScrollTrigger scrub. Not installed here; GSAP already covers it, so do not add `motion` unless a component truly needs it (ask first).
- `drip-and-garlic/components/ui/` (MIT): `drip-hero.tsx` (intro timeline, pinned scroll-out), `menu-book-3d.tsx` (one long pinned, scrubbed timeline that choreographs many elements).

Update any of them with `git -C <folder> pull`.

## The pattern used on this site

See `src/components/story/TasteStory.tsx` (DOM + GSAP) and `src/components/story/StoryScene.tsx` (3D).

1. **One pinned section, one scrubbed timeline.** `ScrollTrigger` with `pin: true`, `scrub: 1`, `end: "+=N%"`.
   Timeline positions are "beats", not seconds: the scroll distance is shared out in proportion.
2. **Shared progress object.** The timeline also tweens plain numbers on a `useRef` object
   (`{ explode: 0, assemble: 0 }`). The 3D scene reads them every frame in `useFrame`. Never `setState` per frame
   (R3F pitfall): mutate refs.
3. **3D poses are blends.** Each ingredient has a pose per scene (on the skewer, in the spiral, on the plate);
   the frame position is a mix of those by the progress values, with a small per-piece stagger.
4. **Labels follow 3D objects.** Project the anchor's world position with `vector.project(camera)` inside `useFrame`
   and write `transform` / SVG line coordinates straight to DOM refs.
5. **Text reveals.** `SplitText` with `mask: "lines"` and a `yPercent: 110 → 0` tween gives the "lines slide up out of
   a slot" heading. Call `split.revert()` on cleanup (`useGSAP` / `gsap.context` does it with `revertOnUpdate`).
6. **Smooth scroll.** Lenis is already wired to `ScrollTrigger.update` in `src/components/motion/SmoothScroll.tsx`.
   Pins work with it; do not add a second smooth-scroll library.
7. **Cleanup and React.** Use `useGSAP(() => {...}, { scope })` from `@gsap/react`: it reverts tweens, ScrollTriggers and
   SplitText on unmount and is safe under React Strict Mode.

## Rules

- Respect `prefers-reduced-motion`: no pin or scrub; show the final scene still.
- Keep the canvas `pointer-events: none` so it never blocks scrolling, and stop rendering (`frameloop="never"`) when the
  section is off screen.
- Colours and words live in `src/content.ts` (`story`), so the look can be re-branded without touching the timeline.
- Check `npm run lint`, `npm run build`, and the page at 1366 px and 375 px wide. In a hidden browser preview the
  frame rate drops, so judge motion in a real visible tab.
