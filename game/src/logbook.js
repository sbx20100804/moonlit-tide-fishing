// logbook.js — what the day was worth: every catch, the species tally and
// the final score. Kept apart from the game state so the log panel, the
// catch card and the day-end summary all read from one honest ledger.

import { SPECIES, RARITY } from './species.js';

export const DAY_GOAL_COINS = 500;   // earn this and the day is won
export const CASTS_PER_DAY = 14;

export class Logbook {
  constructor() {
    this.entries = [];       // {speciesId, name, kg, coins, rarity, phase, spot, trophy}
    this.coinsEarned = 0;    // gross earnings (spending does not erase them)
    this.best = null;        // heaviest entry
    this.escaped = 0;
    this.snapped = 0;
    this.missed = 0;
  }

  record(catchResult, phaseName, spotName) {
    const e = {
      speciesId: catchResult.species.id,
      name: catchResult.species.name,
      rarity: catchResult.species.rarity,
      kg: catchResult.kg,
      coins: catchResult.coins,
      trophy: catchResult.trophy,
      phase: phaseName,
      spot: spotName,
    };
    this.entries.push(e);
    this.coinsEarned += e.coins;
    if (!this.best || e.kg > this.best.kg) this.best = e;
    return e;
  }

  get count() { return this.entries.length; }

  speciesSeen() {
    const seen = new Map();
    for (const e of this.entries) {
      const row = seen.get(e.speciesId) || { count: 0, bestKg: 0, coins: 0 };
      row.count += 1;
      row.bestKg = Math.max(row.bestKg, e.kg);
      row.coins += e.coins;
      seen.set(e.speciesId, row);
    }
    return seen;
  }

  get variety() { return this.speciesSeen().size; }

  rarest() {
    let top = null;
    for (const e of this.entries) if (!top || e.rarity > top.rarity) top = e;
    return top;
  }

  // Final tally: earnings carry it, variety and a trophy fish lift the grade.
  score(coinsLeft) {
    const varietyBonus = this.variety * 30;
    const trophyBonus = this.entries.filter((e) => e.trophy).length * 40;
    const bestBonus = this.best ? Math.round(this.best.kg * 6) : 0;
    const total = this.coinsEarned + varietyBonus + trophyBonus + bestBonus;
    const grade = total >= 1100 ? 'S' : total >= 800 ? 'A' : total >= 550 ? 'B'
      : total >= 320 ? 'C' : 'D';
    return {
      coinsEarned: this.coinsEarned, coinsLeft, varietyBonus, trophyBonus,
      bestBonus, total, grade,
      goalMet: this.coinsEarned >= DAY_GOAL_COINS,
    };
  }

  // Rows for the log panel: every species in the lake, caught or still a '?'.
  panelRows() {
    const seen = this.speciesSeen();
    return SPECIES.map((s) => {
      const row = seen.get(s.id);
      return {
        species: s,
        caught: !!row,
        count: row ? row.count : 0,
        bestKg: row ? row.bestKg : 0,
        coins: row ? row.coins : 0,
        rarityName: RARITY[s.rarity].name,
      };
    });
  }
}
