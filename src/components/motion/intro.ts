// The loading screen stays at least this long, so the logo animation can finish.
export const INTRO_SECONDS = 2.4;

// Seconds left before the loading screen lifts. Zero on later visits within the same session.
export const introDelay = () =>
  typeof window === "undefined" ? 0 : Math.max(0, INTRO_SECONDS - performance.now() / 1000);
