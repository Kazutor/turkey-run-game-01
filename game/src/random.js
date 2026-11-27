// A small seeded random source (mulberry32) so a screenshot seed always plays
// the same run, and a live game still varies run to run.

export function createRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** A number in [min, max). */
    range(min, max) {
      return min + (max - min) * next();
    },
    /** An integer in [min, max]. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** Pick one entry of `list`, weighted by the matching `weights` (default 1 each). */
    weighted(list, weights) {
      let total = 0;
      for (let i = 0; i < list.length; i += 1) total += weights?.[i] ?? 1;
      let roll = next() * total;
      for (let i = 0; i < list.length; i += 1) {
        roll -= weights?.[i] ?? 1;
        if (roll <= 0) return list[i];
      }
      return list[list.length - 1];
    },
  };
}
