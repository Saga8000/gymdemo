/** Pixels per frame, written by the smooth scroller and read by the glass and liquid effects */
export const scrollSpeed = { now: 0 };

/** Scrolls the page smoothly to a height. The smooth scroller swaps in its own version. */
export const glide = { to: (y: number) => window.scrollTo({ top: y }) };

/** Weights hitting the floor, as shares of the canvas from bottom left. The liquid turns each into a ripple. */
export const splashes: { x: number; y: number; power: number }[] = [];
