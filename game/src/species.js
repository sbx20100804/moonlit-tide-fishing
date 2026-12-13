// species.js — the lake's fish, its four fishing spots, and the day's phases.
//
// Every fish has a rarity, a weight range, a coin value, favourite spots and
// hours, a preferred casting zone (near / mid / far water), a fight profile
// (strength = how hard it pulls, stamina = how long it lasts) and a painted
// look (body colours + silhouette proportions) so it reads as itself both
// under the surface and leaping on the line.

export const PHASES = [
  { id: 'dawn',  name: 'Dawn',  clock: '05:40', casts: [0, 3] },
  { id: 'day',   name: 'Day',   clock: '10:20', casts: [4, 7] },
  { id: 'dusk',  name: 'Dusk',  clock: '17:50', casts: [8, 10] },
  { id: 'night', name: 'Night', clock: '21:10', casts: [11, 13] },
];

export function phaseForCast(castsUsed) {
  for (const p of PHASES) if (castsUsed <= p.casts[1]) return p;
  return PHASES[PHASES.length - 1];
}

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1',
    note: 'Warm, weedy, forgiving. Small fish, quick bites.',
    depth: 0.85, biteSpeed: 1.25,
  },
  {
    id: 'pier', name: 'Old Pier', key: '2',
    note: 'Posts and shade. A bit of everything swims here.',
    depth: 1.0, biteSpeed: 1.0,
  },
  {
    id: 'channel', name: 'Deep Channel', key: '3',
    note: 'Cold dark water. Slow bites, heavy fish, hard fights.',
    depth: 1.3, biteSpeed: 0.72,
  },
  {
    id: 'cove', name: 'Moonlit Cove', key: '4',
    note: 'Quiet and silver. Best after dark — strange things rise.',
    depth: 1.1, biteSpeed: 0.9,
  },
];

// rarity: 0 common, 1 uncommon, 2 rare, 3 epic, 4 legendary
export const RARITY = [
  { name: 'Common',    color: '#b8c7d9', mult: 1 },
  { name: 'Uncommon',  color: '#7fe0a8', mult: 1.6 },
  { name: 'Rare',      color: '#6fc3ff', mult: 2.6 },
  { name: 'Epic',      color: '#c99aff', mult: 4.2 },
  { name: 'Legendary', color: '#ffd97a', mult: 7 },
];

const F = (o) => o; // readability tag for the table below

export const SPECIES = [
  F({ id: 'minnow', name: 'Silver Minnow', rarity: 0, kg: [0.05, 0.3], coins: 6,
      spots: { reeds: 10, pier: 6, channel: 1, cove: 4 },
      times: { dawn: 8, day: 10, dusk: 7, night: 2 }, zone: 'near',
      strength: 0.25, stamina: 0.3,
      look: { body: '#c9d6e2', belly: '#f2f6fa', fin: '#93a9bd', accent: '#5f7d99',
              len: 0.55, depth: 0.30, tail: 0.30, pattern: 'stripe' },
      blurb: 'A flash of tin in the shallows. Barely a mouthful.' }),
  F({ id: 'perch', name: 'Ember Perch', rarity: 0, kg: [0.2, 0.9], coins: 14,
      spots: { reeds: 8, pier: 9, channel: 3, cove: 3 },
      times: { dawn: 7, day: 9, dusk: 8, night: 1 }, zone: 'near',
      strength: 0.45, stamina: 0.45,
      look: { body: '#7fae5a', belly: '#e8e3b0', fin: '#e07b39', accent: '#3d5c2a',
              len: 0.7, depth: 0.48, tail: 0.34, pattern: 'bars' },
      blurb: 'Striped, spiky and always hungry at first light.' }),
  F({ id: 'roach', name: 'Copper Roach', rarity: 0, kg: [0.15, 0.7], coins: 11,
      spots: { reeds: 9, pier: 7, channel: 2, cove: 5 },
      times: { dawn: 9, day: 8, dusk: 6, night: 2 }, zone: 'mid',
      strength: 0.4, stamina: 0.4,
      look: { body: '#b98a5e', belly: '#f0ddc4', fin: '#c9552e', accent: '#7a4a26',
              len: 0.68, depth: 0.42, tail: 0.32, pattern: 'scales' },
      blurb: 'Copper scales, red fins, no respect for your bait.' }),
  F({ id: 'bream', name: 'Honey Bream', rarity: 0, kg: [0.4, 1.6], coins: 18,
      spots: { reeds: 6, pier: 8, channel: 5, cove: 4 },
      times: { dawn: 6, day: 7, dusk: 9, night: 3 }, zone: 'mid',
      strength: 0.55, stamina: 0.6,
      look: { body: '#c8a44e', belly: '#f4e6bb', fin: '#8a6d2f', accent: '#6e5518',
              len: 0.78, depth: 0.62, tail: 0.3, pattern: 'scales' },
      blurb: 'A deep golden disc that fights sideways, like a sail.' }),
  F({ id: 'trout', name: 'Speckled Trout', rarity: 1, kg: [0.3, 1.8], coins: 34,
      spots: { reeds: 2, pier: 5, channel: 9, cove: 6 },
      times: { dawn: 10, day: 5, dusk: 9, night: 2 }, zone: 'mid',
      strength: 0.8, stamina: 0.65,
      look: { body: '#6d8f7a', belly: '#f3e9d2', fin: '#c96f4a', accent: '#a63d2a',
              len: 0.92, depth: 0.4, tail: 0.36, pattern: 'spots' },
      blurb: 'Cold-water sprinter. Leaps first, thinks later.' }),
  F({ id: 'bass', name: 'Lantern Bass', rarity: 1, kg: [0.5, 2.6], coins: 40,
      spots: { reeds: 5, pier: 10, channel: 6, cove: 4 },
      times: { dawn: 8, day: 6, dusk: 10, night: 4 }, zone: 'near',
      strength: 0.95, stamina: 0.75,
      look: { body: '#4e7a52', belly: '#e9efc9', fin: '#33573a', accent: '#223d28',
              len: 0.95, depth: 0.5, tail: 0.38, pattern: 'stripe' },
      blurb: 'Ambushes from the pier posts at dusk. Hits like a door.' }),
  F({ id: 'pike', name: 'Reed Pike', rarity: 1, kg: [0.8, 4.2], coins: 52,
      spots: { reeds: 10, pier: 4, channel: 5, cove: 2 },
      times: { dawn: 9, day: 7, dusk: 8, night: 1 }, zone: 'far',
      strength: 1.15, stamina: 0.7,
      look: { body: '#5c7a3d', belly: '#eef0d0', fin: '#47602c', accent: '#d8e6a0',
              len: 1.25, depth: 0.34, tail: 0.4, pattern: 'spots' },
      blurb: 'A green torpedo with teeth. Mind the slack line.' }),
  F({ id: 'carp', name: 'Amber Carp', rarity: 1, kg: [1.0, 5.5], coins: 46,
      spots: { reeds: 7, pier: 6, channel: 7, cove: 5 },
      times: { dawn: 5, day: 8, dusk: 7, night: 5 }, zone: 'far',
      strength: 1.0, stamina: 1.1,
      look: { body: '#b07a35', belly: '#f2dcb4', fin: '#7d5423', accent: '#5e3c14',
              len: 1.05, depth: 0.55, tail: 0.42, pattern: 'scales' },
      blurb: 'Slow, heavy, stubborn. A tug-of-war with a gold bar.' }),
  F({ id: 'catfish', name: 'Mudwhisker', rarity: 2, kg: [1.5, 8.0], coins: 85,
      spots: { reeds: 3, pier: 6, channel: 10, cove: 6 },
      times: { dawn: 3, day: 2, dusk: 8, night: 10 }, zone: 'far',
      strength: 1.35, stamina: 1.25,
      look: { body: '#4a4a63', belly: '#b9b4c9', fin: '#34344a', accent: '#23233a',
              len: 1.2, depth: 0.46, tail: 0.44, pattern: 'plain' },
      blurb: 'Whiskers, mud and muscle. Comes up only after dark.' }),
  F({ id: 'koi', name: 'Paper Koi', rarity: 2, kg: [0.6, 3.0], coins: 110,
      spots: { reeds: 4, pier: 3, channel: 2, cove: 10 },
      times: { dawn: 8, day: 4, dusk: 7, night: 6 }, zone: 'mid',
      strength: 0.85, stamina: 0.9,
      look: { body: '#f4ede0', belly: '#fffaf0', fin: '#e8d9c0', accent: '#d94f30',
              len: 0.98, depth: 0.48, tail: 0.5, pattern: 'patches' },
      blurb: 'White and vermilion, like a folded letter. Collectors pay well.' }),
  F({ id: 'eel', name: 'Glass Eel', rarity: 2, kg: [0.4, 2.2], coins: 95,
      spots: { reeds: 2, pier: 5, channel: 8, cove: 8 },
      times: { dawn: 1, day: 1, dusk: 6, night: 11 }, zone: 'far',
      strength: 1.1, stamina: 1.0,
      look: { body: '#9fd8d2', belly: '#e6fffa', fin: '#5fb3ab', accent: '#2e7d76',
              len: 1.45, depth: 0.22, tail: 0.2, pattern: 'glow' },
      blurb: 'Nearly transparent, faintly lit. Slips hooks for fun.' }),
  F({ id: 'sturgeon', name: 'Old Sturgeon', rarity: 3, kg: [4.0, 16.0], coins: 210,
      spots: { reeds: 0, pier: 2, channel: 10, cove: 3 },
      times: { dawn: 4, day: 3, dusk: 6, night: 7 }, zone: 'far',
      strength: 1.7, stamina: 1.6,
      look: { body: '#6b7280', belly: '#d9dde3', fin: '#4b5563', accent: '#2f3642',
              len: 1.5, depth: 0.42, tail: 0.46, pattern: 'plates' },
      blurb: 'Armoured, ancient, enormous. Bring the good line.' }),
  F({ id: 'moonfish', name: 'Moonfish', rarity: 3, kg: [0.8, 3.6], coins: 240,
      spots: { reeds: 0, pier: 1, channel: 4, cove: 11 },
      times: { dawn: 0, day: 0, dusk: 3, night: 12 }, zone: 'mid',
      strength: 1.25, stamina: 1.05,
      look: { body: '#cdd8ff', belly: '#ffffff', fin: '#93a7e8', accent: '#5a74c9',
              len: 0.9, depth: 0.78, tail: 0.34, pattern: 'glow' },
      blurb: 'A round silver disc that only rises under a full moon.' }),
  F({ id: 'leviathan', name: 'Tide Leviathan', rarity: 4, kg: [9.0, 28.0], coins: 650,
      spots: { reeds: 0, pier: 0, channel: 6, cove: 7 },
      times: { dawn: 0, day: 0, dusk: 2, night: 9 }, zone: 'far',
      strength: 2.1, stamina: 2.0,
      look: { body: '#2e5f6e', belly: '#cfe8dd', fin: '#1d4250', accent: '#ffd97a',
              len: 1.8, depth: 0.5, tail: 0.55, pattern: 'glow' },
      blurb: 'The lake\'s oldest rumour, with gold along its spine.' }),
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// Weight the table for one cast: spot, hour, landing zone and lure quality
// all move the odds, so where and when you fish is a real decision.
export function rollSpecies(rng, spotId, phaseId, zone, lureTier) {
  const rows = [];
  for (const s of SPECIES) {
    const spotW = s.spots[spotId] ?? 0;
    const timeW = s.times[phaseId] ?? 0;
    if (spotW <= 0 || timeW <= 0) continue;
    let w = spotW * timeW;
    // Rarity is the main brake; better lures loosen it.
    const rarityBrake = [1, 0.42, 0.16, 0.055, 0.016][s.rarity];
    w *= rarityBrake * Math.pow(1 + lureTier * 0.55, s.rarity);
    // Landing in the fish's preferred water matters.
    w *= s.zone === zone ? 1.9 : 0.55;
    rows.push({ w, s });
  }
  return rng.weighted(rows).s;
}

// A caught fish: weight rolled inside the species range (big ones are rarer),
// value from weight, rarity and how clean the strike was.
export function rollCatch(rng, species, strikeQuality) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rng.next(), 1.6); // skew small; trophies stay special
  const kg = lo + (hi - lo) * t;
  const sizeFrac = (kg - lo) / (hi - lo || 1);
  let coins = species.coins * (0.55 + sizeFrac * 1.5) * RARITY[species.rarity].mult / 3.1;
  if (strikeQuality === 'perfect') coins *= 1.25;
  return {
    species, kg: Math.round(kg * 100) / 100,
    coins: Math.max(1, Math.round(coins)),
    trophy: sizeFrac > 0.85,
  };
}
