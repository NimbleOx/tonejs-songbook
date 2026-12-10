// Seeded randomness, so the same song number always makes the same song.

// mulberry32: small, fast, and good enough for music
function generator(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A short text to a number (FNV-1a), for forking streams by name
function hash(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * A random stream from a seed. `fork(name)` makes an independent stream, so
 * the drums' randomness doesn't shift when the bass asks for one more number.
 */
export function random(seed) {
  const next = generator(seed);
  return {
    next,
    /** A whole number from 0 to n - 1 */
    int: (n) => Math.floor(next() * n),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    /** A number from the normal distribution (mean 0, spread 1) */
    normal() {
      const u = 1 - next();
      const v = next();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
    fork: (name) => random(hash(`${seed}:${name}`)),
  };
}

export const newSeed = () => 1 + Math.floor(Math.random() * 99999);
