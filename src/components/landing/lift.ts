// The scroll-driven lift at the top of the page. Hero.tsx writes how far you've scrolled through
// it, and the 3D scene reads that every frame. Nothing here is React state, so scrolling stays smooth.

export const lift = { p: 0 }; // 0 at the top of the page, 1 when the last rep is locked out
export const REST_YAW = -1.17;

export const REPS = [
  { when: "Month 1", plates: [25], kg: 70, text: "You learn the lift with a coach beside you." },
  { when: "Month 3", plates: [25, 20], kg: 110, text: "Small jumps every week start to add up." },
  { when: "Month 6", plates: [25, 20, 15], kg: 140, text: "You load the bar you used to walk past." },
];

const START = 0.16, LENGTH = (1 - START) / REPS.length;
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Where the story is at scroll position p: `front` turns the bar to face you, `up` is how high it's lifted */
export function moment(p: number) {
  const rep = p < START - 0.03 ? 0 : Math.min(REPS.length, 1 + Math.max(0, Math.floor((p - START) / LENGTH)));
  const t = rep ? (p - START) / LENGTH - (rep - 1) : 0;
  // load, pull, hold, then lower it again. The last rep stays up.
  const pull = rep ? smooth(0.12, 0.56, t) : 0;
  const up = rep < REPS.length ? pull * (1 - smooth(0.82, 1, t)) : pull;
  return { front: smooth(0, 0.2, p), rep, pull, up };
}
