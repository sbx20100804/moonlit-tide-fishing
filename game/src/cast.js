// cast.js — aiming, the power throw, and the wait for a bite.
//
// The player aims a target ring on the water and holds to charge power.
// Power maps to distance: too little and the lure falls short, too much and
// it sails past. Where it lands decides the zone (near/mid/far water), and
// landing inside the drifting feeding ring is a sweet spot that speeds the
// bite and fattens the odds. Then the bobber game: nibbles tease, one real
// plunge is the bite, and the strike must land inside its window.

import { CAST_AREA } from './water.js';
import { clamp } from './fight.js';

export function zoneOf(y) {
  if (y > 512) return 'near';
  if (y > 424) return 'mid';
  return 'far';
}

export const ZONE_LABEL = { near: 'Near water', mid: 'Mid water', far: 'Far water' };

// Power 0..100 needed to reach a target at height y (far water needs more).
export function powerForY(y) {
  const f = (CAST_AREA.y1 - y) / (CAST_AREA.y1 - CAST_AREA.y0); // 0 near, 1 far
  return 18 + f * 76;
}

// Where the lure actually lands given aim + charged power. Error grows with
// how far the power was from perfect; a better rod (bigger sweet ring)
// also steadies the throw.
export function landingSpot(rng, aim, power, rodTier) {
  const need = powerForY(aim.y);
  const err = power - need; // + overshoot (farther, smaller y), - short
  const steady = 1 - rodTier * 0.16;
  const y = clamp(aim.y - err * 3.4 * steady + rng.range(-7, 7) * steady,
    CAST_AREA.y0 - 6, CAST_AREA.y1 + 10);
  const x = clamp(aim.x + rng.range(-16, 16) * steady * (1 + Math.abs(err) / 26),
    CAST_AREA.x0, CAST_AREA.x1);
  return { x, y, err, zone: zoneOf(y) };
}

// The feeding ring drifts slowly; landing in it is the sweet spot.
export class FeedingRing {
  constructor(rng) {
    this.rng = rng;
    this.x = rng.range(560, 1120);
    this.y = rng.range(370, 590);
    this.tx = this.x; this.ty = this.y;
    this.retarget = 0;
  }
  update(dt) {
    this.retarget -= dt;
    if (this.retarget <= 0) {
      this.retarget = this.rng.range(4, 8);
      this.tx = this.rng.range(500, 1180);
      this.ty = this.rng.range(356, 610);
    }
    this.x += (this.tx - this.x) * dt * 0.14;
    this.y += (this.ty - this.y) * dt * 0.14;
  }
  contains(x, y, radius) {
    const dx = x - this.x;
    const dy = (y - this.y) * 2.6; // rings are ellipses on the water
    return dx * dx + dy * dy <= radius * radius;
  }
}

// The wait: nibbles at random, then the bite. Timings scale with spot and
// lure so gear and place are felt in the fingers, not just the odds table.
export class BiteWait {
  constructor(rng, { biteSpeed, sweet }) {
    this.rng = rng;
    this.state = 'waiting'; // waiting | nibbling | biting | done
    const base = rng.range(2.4, 6.2) / biteSpeed;
    this.biteAt = sweet ? base * 0.55 : base;
    this.t = 0;
    this.nextNibble = rng.range(0.7, 1.8);
    this.nibbleT = 0;      // >0 while the bobber dips teasingly
    this.biteT = 0;        // time since the real bite began
    this.events = [];
  }
  update(dt) {
    this.t += dt;
    if (this.state === 'waiting') {
      if (this.nibbleT > 0) this.nibbleT -= dt;
      this.nextNibble -= dt;
      if (this.nextNibble <= 0 && this.t < this.biteAt - 0.5) {
        this.nibbleT = 0.34;
        this.nextNibble = this.rng.range(0.8, 2.0);
        this.events.push('nibble');
      }
      if (this.t >= this.biteAt) {
        this.state = 'biting';
        this.biteT = 0;
        this.events.push('bite');
      }
    } else if (this.state === 'biting') {
      this.biteT += dt;
    }
  }
  // Strike quality from how fast the player reacted inside the window.
  strike(windowSec) {
    if (this.state !== 'biting') return 'early';
    if (this.biteT > windowSec) return 'late';
    return this.biteT < windowSec * 0.38 ? 'perfect' : 'good';
  }
  get bobberDip() {
    if (this.state === 'biting') return 1;
    if (this.nibbleT > 0) return 0.45 * Math.sin((0.34 - this.nibbleT) / 0.34 * Math.PI);
    return 0;
  }
}
