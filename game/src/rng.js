// rng.js — seeded pseudo-random numbers, so a day can be replayed from ?seed=.
//
// The whole game draws from one stream created here. Given the same seed and
// the same casts, the same fish bite in the same order, which makes the
// screenshot staging (?shot=) and the headless play-through test repeatable.

export function makeRng(seed) {
  // mulberry32: tiny, fast, good enough for fish.
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    chance(p) { return next() < p; },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    // Weighted choice over [{w, ...}] rows; returns the row.
    weighted(rows) {
      let total = 0;
      for (const r of rows) total += r.w;
      let roll = next() * total;
      for (const r of rows) { roll -= r.w; if (roll <= 0) return r; }
      return rows[rows.length - 1];
    },
  };
}

export function seedFromUrl(fallback) {
  try {
    const q = new URLSearchParams(location.search);
    const s = q.get('seed');
    if (s !== null && s !== '') {
      const n = Number(s);
      if (Number.isFinite(n)) return Math.floor(Math.abs(n)) % 2147483647 || 1;
      // Allow word seeds ("tide") by hashing the characters.
      let h = 2166136261;
      for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
      return (h >>> 0) % 2147483647 || 1;
    }
  } catch { /* file:// with no query — fall through */ }
  return fallback;
}

export function shotFromUrl() {
  try { return new URLSearchParams(location.search).get('shot') || ''; }
  catch { return ''; }
}
