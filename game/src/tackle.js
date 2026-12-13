// tackle.js — rods, line and lures: the shop's three upgrade tracks.
//
// Gear is not decoration. A better rod widens the sweet-spot ring and calms
// tension while reeling; stronger line raises the snap limit and forgives a
// longer slack; a brighter lure speeds up bites, stretches the strike
// window and pulls rarer fish toward the hook (see species.rollSpecies).

export const TRACKS = [
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    blurb: 'Cast control + gentler tension',
    tiers: [
      { name: 'Bamboo Rod',    price: 0,   sweet: 46, tensionCalm: 1.0 },
      { name: 'Willow Rod',    price: 60,  sweet: 62, tensionCalm: 0.86 },
      { name: 'Carbon Rod',    price: 160, sweet: 80, tensionCalm: 0.72 },
      { name: 'Moonwood Rod',  price: 340, sweet: 104, tensionCalm: 0.58 },
    ],
  },
  {
    id: 'line', name: 'Line', icon: 'line',
    blurb: 'Snap limit + slack forgiveness',
    tiers: [
      { name: 'Twine Line',    price: 0,   snapAt: 100, slackTime: 2.2 },
      { name: 'Braided Line',  price: 55,  snapAt: 112, slackTime: 2.8 },
      { name: 'Silk Line',     price: 150, snapAt: 126, slackTime: 3.5 },
      { name: 'Starline',      price: 320, snapAt: 142, slackTime: 4.4 },
    ],
  },
  {
    id: 'lure', name: 'Lure', icon: 'lure',
    blurb: 'Faster bites, rarer fish',
    tiers: [
      { name: 'Bread Crust',   price: 0,   biteSpeed: 1.0,  strikeWindow: 0.95 },
      { name: 'Copper Spoon',  price: 45,  biteSpeed: 1.25, strikeWindow: 1.1 },
      { name: 'Firefly Jig',   price: 130, biteSpeed: 1.5,  strikeWindow: 1.3 },
      { name: 'Moon Pearl',    price: 300, biteSpeed: 1.85, strikeWindow: 1.55 },
    ],
  },
];

export function newTackle() {
  return { rod: 0, line: 0, lure: 0 };
}

export function tierOf(tackle, trackId) {
  const track = TRACKS.find((t) => t.id === trackId);
  return track.tiers[tackle[trackId]];
}

export function nextTier(tackle, trackId) {
  const track = TRACKS.find((t) => t.id === trackId);
  const next = tackle[trackId] + 1;
  return next < track.tiers.length ? track.tiers[next] : null;
}

// Attempt a purchase. Returns {ok, message}; never lets coins go negative.
export function buy(tackle, coins, trackId) {
  const next = nextTier(tackle, trackId);
  if (!next) return { ok: false, coins, message: 'Already the finest gear on the lake.' };
  if (coins < next.price) {
    return { ok: false, coins, message: `Need ${next.price - coins} more coins for the ${next.name}.` };
  }
  tackle[trackId] += 1;
  return { ok: true, coins: coins - next.price, message: `${next.name} equipped!` };
}
