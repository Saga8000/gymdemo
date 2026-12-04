// Plate sizes in units of 10 cm, close to real competition plates
export const BAR_KG = 20;

export type PlateSpec = { kg: number; radius: number; thick: number; tone: "brand" | "coal" | "bone" | "ring" | "steel" };
export const PLATES: PlateSpec[] = [
  { kg: 25, radius: 2.25, thick: 0.66, tone: "brand" },
  { kg: 20, radius: 2.25, thick: 0.58, tone: "coal" },
  { kg: 15, radius: 2.25, thick: 0.48, tone: "bone" },
  { kg: 10, radius: 2.25, thick: 0.38, tone: "ring" },
  { kg: 5, radius: 1.2, thick: 0.3, tone: "steel" },
  { kg: 2.5, radius: 0.95, thick: 0.22, tone: "steel" },
];
export const specOf = (kg: number) => PLATES.find((p) => p.kg === kg)!;

/** Room on each sleeve once the collar clamp is on */
export const SLEEVE = 3.55;
export const GAP = 0.03;
export const used = (kgs: number[]) => kgs.reduce((s, k) => s + specOf(k).thick + GAP, 0);
export const fits = (kgs: number[], kg: number) => used(kgs) + specOf(kg).thick <= SLEEVE;
export const total = (kgs: number[]) => BAR_KG + 2 * kgs.reduce((s, k) => s + k, 0);

/** Epley: the usual estimate of a one-rep max from a set of several reps */
export const oneRepMax = (kg: number, reps: number) => (reps === 1 ? kg : Math.round((kg * (1 + reps / 30)) / 2.5) * 2.5);
