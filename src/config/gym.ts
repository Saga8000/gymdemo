// Everything the public site says about this gym. Replace it per client.
// Coaches, reviews, address and class times below are sample content.

export const GYM = {
  area: "Baner, Pune",
  address: "2nd Floor, Baner Road, Baner, Pune 411045",
  whatsapp: "918157978448", // every form on the website sends its message here. Country code first, digits only.
  map: { lat: 18.559, lon: 73.7868 },
  // index 0 is Sunday
  hours: [
    { day: "Sunday", open: 7, close: 13 },
    { day: "Monday", open: 5, close: 23 },
    { day: "Tuesday", open: 5, close: 23 },
    { day: "Wednesday", open: 5, close: 23 },
    { day: "Thursday", open: 5, close: 23 },
    { day: "Friday", open: 5, close: 23 },
    { day: "Saturday", open: 6, close: 21 },
  ],
};

export type Zone = {
  id: string;
  name: string;
  area: string; // CSS grid-area on the floor plan
  size: number; // square metres
  img: string;
  alt: string;
  text: string;
  kit: [string, number][];
};

export const ZONES: Zone[] = [
  {
    id: "platforms", name: "Platforms", area: "1 / 1 / 4 / 4", size: 140, img: "/img/platforms.jpg",
    alt: "Lifter gripping a loaded barbell on a rubber floor",
    text: "Deadlifts, cleans and snatches, on rubber you're allowed to drop a bar on.",
    kit: [["Lifting platforms", 6], ["Competition bars", 8], ["Calibrated plate sets", 6]],
  },
  {
    id: "racks", name: "Racks", area: "1 / 4 / 3 / 7", size: 110, img: "/img/racks.jpg",
    alt: "Lifter pressing a barbell overhead at a power rack",
    text: "Enough racks that a 7 pm squat session doesn't start with a queue.",
    kit: [["Power racks", 8], ["Competition benches", 5], ["Specialty bars", 7]],
  },
  {
    id: "dumbbells", name: "Dumbbells", area: "3 / 4 / 5 / 7", size: 85, img: "/img/dumbbells.jpg",
    alt: "Long rack of dumbbells",
    text: "Pairs from 2.5 to 60 kg, so your last set is never limited by the rack.",
    kit: [["Dumbbell pairs", 24], ["Adjustable benches", 10], ["Cable stations", 4]],
  },
  {
    id: "turf", name: "Turf", area: "4 / 1 / 6 / 4", size: 90, img: "/img/turf.jpg",
    alt: "Battle ropes on the turf",
    text: "Twenty metres of turf for sleds, carries and the sessions you'll feel tomorrow.",
    kit: [["Sleds", 4], ["Air bikes and rowers", 9], ["Kettlebells", 30]],
  },
  {
    id: "studio", name: "Studio", area: "5 / 4 / 6 / 7", size: 60, img: "/img/studio.jpg",
    alt: "Class exercising on mats",
    text: "A quiet room with a closed door, for mobility work and anyone new to training.",
    kit: [["Mats", 20], ["Resistance band sets", 20], ["Foam rollers", 16]],
  },
];

export type Coach = { id: string; name: string; focus: string; years: number; img: string; pos: string; bio: string; asks: string[] };

export const COACHES: Coach[] = [
  { id: "kabir", name: "Kabir Sethi", focus: "Powerlifting", years: 11, img: "/img/coach-kabir.jpg", pos: "50% 30%", bio: "Runs the platforms. Will fix your deadlift before he lets you add weight to it.", asks: ["Squat, bench and deadlift technique", "Your first competition", "Coming back after a layoff"] },
  { id: "meera", name: "Meera Iyer", focus: "Strength for beginners", years: 8, img: "/img/coach-meera.jpg", pos: "50% 25%", bio: "Teaches the Barbell basics class, where most members touch a bar for the first time.", asks: ["Starting from zero", "Training around a desk job", "Building a three-day week"] },
  { id: "rohan", name: "Rohan Deshmukh", focus: "Conditioning", years: 6, img: "/img/coach-rohan.jpg", pos: "50% 30%", bio: "Turf, sleds and engines. Keeps the sessions short and the rest honest.", asks: ["Fat loss without living on a treadmill", "Football and running fitness", "30-minute sessions"] },
  { id: "ananya", name: "Ananya Rao", focus: "Mobility", years: 9, img: "/img/coach-ananya.jpg", pos: "50% 30%", bio: "The reason half our lifters can finally squat below parallel.", asks: ["Stiff hips and shoulders", "Recovery between heavy days", "Training through pregnancy"] },
];

export type ClassKind = "Strength" | "Conditioning" | "Mobility";
export type GymClass = { name: string; kind: ClassKind; coach: string; h: number; m: number; mins: number; spots: number };

const c = (name: string, kind: ClassKind, coach: string, h: number, m: number, mins: number, spots: number): GymClass => ({ name, kind, coach, h, m, mins, spots });

const A = [
  c("Barbell basics", "Strength", "Meera Iyer", 6, 0, 60, 10),
  c("Engine", "Conditioning", "Rohan Deshmukh", 7, 15, 45, 14),
  c("Open hips", "Mobility", "Ananya Rao", 8, 30, 45, 16),
  c("Squat club", "Strength", "Kabir Sethi", 18, 0, 75, 8),
  c("Sled session", "Conditioning", "Rohan Deshmukh", 19, 30, 45, 12),
  c("Wind down", "Mobility", "Ananya Rao", 20, 30, 40, 18),
];
const B = [
  c("Engine", "Conditioning", "Rohan Deshmukh", 6, 0, 45, 14),
  c("Bench club", "Strength", "Kabir Sethi", 7, 0, 75, 8),
  c("Shoulders that work", "Mobility", "Ananya Rao", 9, 0, 45, 16),
  c("Barbell basics", "Strength", "Meera Iyer", 18, 30, 60, 10),
  c("Kettlebell hour", "Conditioning", "Rohan Deshmukh", 19, 45, 60, 12),
];
// index 0 is Sunday
export const TIMETABLE: GymClass[][] = [
  [c("Long stretch", "Mobility", "Ananya Rao", 8, 0, 60, 18), c("Team workout", "Conditioning", "Rohan Deshmukh", 9, 30, 60, 20)],
  A, B, A,
  B,
  [...A.slice(0, 3), c("Deadlift Friday", "Strength", "Kabir Sethi", 18, 0, 75, 8), c("Wind down", "Mobility", "Ananya Rao", 20, 0, 40, 18)],
  [c("Barbell basics", "Strength", "Meera Iyer", 8, 0, 60, 10), c("Technique lab", "Strength", "Kabir Sethi", 9, 30, 75, 8), c("Sled session", "Conditioning", "Rohan Deshmukh", 11, 0, 45, 12), c("Open hips", "Mobility", "Ananya Rao", 17, 0, 45, 16)],
];

export const REVIEWS = [
  { quote: "I'd never touched a barbell. Eight weeks of Barbell basics later I deadlifted my own bodyweight.", name: "Sneha", since: "Joined in March" },
  { quote: "They message me before my plan runs out and I pay on my phone. No one chases me at the front desk any more.", name: "Imran", since: "Monthly member" },
  { quote: "Nobody stares, nobody grunts for an audience. The coaches know my name and my numbers.", name: "Lakshmi", since: "Yearly member" },
];

export const PLAN_COPY: Record<string, { pitch: string; perks: string[] }> = {
  Monthly: { pitch: "Try a full training month with no lock-in.", perks: ["Every zone, all opening hours", "Two classes a week", "Starting-weights session with a coach"] },
  Quarterly: { pitch: "Long enough to see your numbers move.", perks: ["Every zone, all opening hours", "Unlimited classes", "A written programme, updated monthly", "One 7-day pause"] },
  Yearly: { pitch: "For people who already know they're staying.", perks: ["Everything in Quarterly", "Four one-to-one technique sessions", "Up to 30 days of pauses", "Two guest passes a month"] },
};

export const clock = (h: number, m = 0) => `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
