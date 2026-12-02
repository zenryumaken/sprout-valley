// Sprout Valley — a small seeded random generator, so the same seed always
// grows the same garden. Real play seeds it from the clock; the screenshot
// scenes and the ?seed= URL parameter pin it for a reproducible frame.

/** mulberry32: a tiny deterministic PRNG with a good spread for its size. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A seeded roller with the helpers the world and the shots both use. */
export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    /** A float in [0, 1). */
    float: () => next(),
    /** An integer in [min, max] inclusive. */
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    /** True with the given probability. */
    chance: (p) => next() < p,
    /** One element of an array, uniformly. */
    pick: (arr) => arr[Math.floor(next() * arr.length)],
  };
}
