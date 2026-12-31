/**
 * Shared motion tokens for Smart Laybuy.
 * CSS custom properties in globals.css mirror these values so stylesheet
 * transitions and Motion/NumberFlow animations stay in the same family.
 *
 * bezier-easing lives inside Motion already; we keep the control points here
 * and pass them as cubic-bezier tuples rather than adding a second easing lib.
 */

export const easeOut = [0.22, 1, 0.36, 1] as const;
export const easeInOut = [0.45, 0, 0.55, 1] as const;

export const duration = {
  press: 0.12,
  fast: 0.18,
  base: 0.28,
  slow: 0.45,
  hero: 0.55,
} as const;

export const springSnappy = {
  type: "spring" as const,
  stiffness: 520,
  damping: 36,
  mass: 0.7,
};

export const springSoft = {
  type: "spring" as const,
  stiffness: 320,
  damping: 30,
  mass: 0.85,
};

export const tweenFast = {
  duration: duration.fast,
  ease: easeOut,
};

export const tweenBase = {
  duration: duration.base,
  ease: easeOut,
};

export const tweenHero = {
  duration: duration.hero,
  ease: easeOut,
};

export const numberFlowTiming = {
  transformTiming: { duration: 450, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  spinTiming: { duration: 450, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  opacityTiming: { duration: 220, easing: "ease-out" },
};

export const nzdFormat = {
  style: "currency" as const,
  currency: "NZD",
};
