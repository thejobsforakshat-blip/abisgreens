---
name: react-bits
description: Use when adding motion, micro-interactions, text effects or animated components to the Abis Greens site. Points to a local copy of React Bits (DavidHDev/react-bits) and says how to pick, copy and adapt a component so it fits the brand instead of looking like a stock demo.
---

# React Bits for Abis Greens

React Bits is a library of copy-in React components (animations, text effects, backgrounds, micro-interactions). It is not an npm package: you copy a component's source into the project and own it.

## Where things are

- Local reference copy (TypeScript + Tailwind variants only): `C:\Users\Akshat Mishra\web flow\reference\react-bits\src\ts-tailwind\`
  - `Animations/` (ClickSpark, Magnet, StarBorder, GlareHover, FadeContent, ...)
  - `Components/` (AnimatedList, Counter, CircularCarousel, Stepper, ...)
  - `Micro/` (FlyingButton, HoldButton, SwipeToast, SpringCheck, ...)
  - `TextAnimations/` (BlurText, SplitText, CountUp, ShinyText, RotatingText, ...)
  - `Backgrounds/` (mostly WebGL; heavy, use sparingly)
- Update it: `git -C "C:\Users\Akshat Mishra\web flow\reference\react-bits" pull`
- Live demos and props: https://reactbits.dev
- Components already in the site: `src/components/reactbits/` (ClickSpark, Counter).

## How to add one

1. Browse the demo on reactbits.dev, then read the source in the local copy. Check its imports first:
   prefer components with no dependencies, or ones using what the site already has (`gsap`, `three`, `@react-three/*`).
   Components importing `motion/react`, `@hugeicons/react` or `ogl` need a new package: ask before adding one.
2. Copy the `.tsx` file into `src/components/reactbits/` unchanged, and add the two-line attribution header
   used in the existing files (source, commit, licence note). Keep `'use client'` on the first line.
3. Use it through a small wrapper or props in the feature component. Do not edit the copied file unless it is
   broken; if you must, say so in the header.
4. Licence: MIT + Commons Clause. Using components inside this website is allowed; selling or redistributing the
   components themselves is not.

## Making it feel like Abis Greens, not a demo

- Colours: only the brand tokens in `src/app/globals.css` (`--brand #64bc1f`, `--brand-light #b1e28c`,
  `--brand-deep #3d7a16`, charcoal `--foreground #232423`, `--surface #f3f9ee`). Never the demo's purple/neon defaults.
- Fonts: Playfair Display (`font-display`) for names and prices, Inter for everything else.
- Motion has a job: confirm an action (spark on add, rolling count), show where something went (fly to basket),
  or reveal content. No ambient effects that compete with the marble platter.
- One signature effect per moment. Do not stack sparks, glows and shimmer on the same button.
- Respect `prefers-reduced-motion` (see `src/components/motion/usePrefersReducedMotion.ts`). ClickSpark already does.
- Keep touch targets at least 44 px and keep every control usable by keyboard.
- Check lint (`npm run lint`), build (`npm run build`) and the page at 1366 px and 375 px wide before calling it done.
