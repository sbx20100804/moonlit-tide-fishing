// fight.js — the tug-of-war once a fish is hooked. Pure model, no drawing.
//
// The fish has distance (metres of line out), stamina and a mood that cycles
// calm -> run -> leap -> tired. Holding reel pulls it in but raises tension,
// fastest while it runs or leaps; releasing lets tension fall but gives line
// back. Tension pinned at the line's snap limit breaks off; tension near
// zero for too long lets the fish shake the hook. Reading the mood — ease
// off during a run, crank while it rests — is the whole skill.

export class Fight {
  constructor(rng, species, gear, spotDepth) {
    this.rng = rng;
    this.species = species;
    this.gear = gear; // {snapAt, slackTime, tensionCalm}
    this.maxDistance = 26 + species.strength * 10 * spotDepth;
    this.distance = this.maxDistance * rng.range(0.75, 0.95);
    this.stamina = species.stamina * 100;
    this.maxStamina = this.stamina;
    this.tension = 34;
    this.mood = 'calm';           // calm | run | leap | tired
    this.moodT = rng.range(0.8, 1.6);
    this.slackT = 0;              // seconds spent dangerously slack
    this.strainT = 0;             // seconds spent at/over the snap limit
    this.time = 0;
    this.outcome = null;          // 'caught' | 'snapped' | 'escaped'
    this.leapPhase = 0;           // 0..1 while leaping, for the renderer
    this.events = [];             // drained by the game for sound/splashes
  }

  get staminaFrac() { return Math.max(0, this.stamina / this.maxStamina); }
  get progress() { return 1 - this.distance / this.maxDistance; }
  get tensionFrac() { return this.tension / this.gear.snapAt; }

  nextMood() {
    const tired = this.staminaFrac < 0.35;
    const roll = this.rng.next();
    if (tired && roll < 0.55) { this.mood = 'tired'; this.moodT = this.rng.range(1.2, 2.2); }
    else if (roll < 0.42) {
      this.mood = 'run';
      this.moodT = this.rng.range(0.7, 1.5) * (0.6 + this.staminaFrac);
      this.events.push('run');
    } else if (roll < 0.58 && this.distance < this.maxDistance * 0.75) {
      this.mood = 'leap'; this.moodT = 0.85; this.leapPhase = 0;
      this.events.push('leap');
    } else { this.mood = 'calm'; this.moodT = this.rng.range(0.9, 1.9); }
  }

  // reeling: true while the player holds. dt in seconds.
  update(dt, reeling) {
    if (this.outcome) return this.outcome;
    this.time += dt;
    const s = this.species;
    const vigor = 0.45 + 0.55 * this.staminaFrac; // tired fish pull softer

    this.moodT -= dt;
    if (this.mood === 'leap') this.leapPhase = Math.min(1, this.leapPhase + dt / 0.85);
    if (this.moodT <= 0) this.nextMood();

    // --- tension -----------------------------------------------------------
    // Even the weakest fish must be able to load the line while reeled, or
    // slack-escape would be unavoidable; strength scales the load, not
    // whether it exists.
    let dTension = -14 * dt; // line relaxes on its own
    if (reeling) {
      const moodLoad = { calm: 44, run: 86, leap: 106, tired: 27 }[this.mood];
      const pull = 0.55 + 0.45 * s.strength;
      dTension += moodLoad * pull * vigor * this.gear.tensionCalm * dt;
    }
    if (this.mood === 'run' && !reeling) dTension += 12 * s.strength * vigor * dt;
    this.tension = clamp(this.tension + dTension, 0, this.gear.snapAt + 18);

    // --- distance ----------------------------------------------------------
    if (reeling) {
      const pull = { calm: 4.6, run: 0.7, leap: 1.4, tired: 6.4 }[this.mood];
      // Reeling against a hot line barely gains; the fish must be eased first.
      const heat = this.tensionFrac > 0.85 ? 0.35 : 1;
      this.distance -= pull * heat * dt;
      this.stamina -= (this.mood === 'run' ? 7 : 4.5) * dt;
    } else {
      const give = { calm: 0.5, run: 5.2, leap: 1.2, tired: 0.1 }[this.mood];
      this.distance += give * s.strength * vigor * dt;
      this.stamina -= 1.1 * dt; // even resting against the hook costs it
    }
    this.distance = clamp(this.distance, 0, this.maxDistance);
    this.stamina = Math.max(0, this.stamina);

    // --- failure clocks ------------------------------------------------------
    if (this.tension >= this.gear.snapAt) {
      this.strainT += dt;
      if (this.strainT > 0.85) { this.outcome = 'snapped'; this.events.push('snap'); }
    } else this.strainT = Math.max(0, this.strainT - dt * 2);

    if (this.tension < 9 && this.mood !== 'tired') {
      this.slackT += dt;
      if (this.slackT > this.gear.slackTime) {
        this.outcome = 'escaped'; this.events.push('escape');
      }
    } else this.slackT = Math.max(0, this.slackT - dt * 1.6);

    if (this.distance <= 0.4) { this.outcome = 'caught'; this.events.push('caught'); }
    return this.outcome;
  }
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
