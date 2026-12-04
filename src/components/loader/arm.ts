// The loading arm's drawing and movement, kept apart from React so it's easy to tweak.
// The visible area is set by the viewBox in Loader.tsx. The elbow is the hinge.

export const ELBOW = { x: 162, y: 162 };
const LOW = 24; // forearm angle at the bottom of a curl, in degrees
const HIGH = 90; // and at the top
const REP = 1050; // milliseconds per curl

/** Upper arm shapes that never move */
export const SHOULDER = { cx: 58, cy: 160, r: 35 };
export const UPPER = "M58 138 L162 143 L162 181 L58 194 Z";
export const TRICEP = { cx: 108, cy: 176, rx: 46, ry: 17 };

/** Forearm, fist and dumbbell, drawn pointing right from the elbow at 0,0 */
export const FOREARM = "M0 -20 C26 -29 58 -20 90 -13 L90 13 C58 18 28 22 0 20 Z";
export const FIST = { x: 82, y: -19, width: 36, height: 38, rx: 13 };
export const BAR = { x: 95, y: -56, width: 10, height: 112, rx: 3 };
export const PLATES = [
  { x: 76, y: -52, width: 48, height: 14, rx: 5 },
  { x: 76, y: 38, width: 48, height: 14, rx: 5 },
  { x: 83, y: -65, width: 34, height: 11, rx: 4 },
  { x: 83, y: 54, width: 34, height: 11, rx: 4 },
];
export const EYES = [78, 110];

export type Frame = { angle: number; bicepY: number; bicepRy: number; eyeRy: number };

/**
 * progress: 0 to 1, how much has loaded. Grows the bicep.
 * ms: time since the loader appeared. Drives the reps.
 * flex: 0 to 1, once loading is done. Brings the arm to the top and holds it there.
 */
export function armFrame(progress: number, ms: number, flex = 0): Frame {
  const wave = 0.5 - 0.5 * Math.cos((ms / REP) * Math.PI * 2);
  const curl = wave + (1 - wave) * flex;
  const ry = 15 + curl * (8 + progress * 14 + flex * 6);
  const blink = ms % 2600 > 2480 ? 0.15 : 1;
  return {
    angle: -(LOW + (HIGH - LOW) * curl),
    bicepRy: ry,
    bicepY: 150 - curl * (2 + progress * 4 + flex * 2),
    // eyes squeeze shut a little with effort, then open wide when it's done
    eyeRy: 5 * blink * (1 - 0.5 * curl) * (1 - flex) + 5.5 * flex,
  };
}
