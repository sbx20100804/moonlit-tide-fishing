// main.js — Moonlit Tide: one day on the lake, dawn to moonrise.
//
// You have 14 casts. Aim at the water, hold to charge the throw, land in
// the feeding ring if you can; watch the bobber, strike on the plunge, then
// fight the fish — crank while it rests, ease off while it runs, never let
// the line go slack or sing too tight. Sell the catch, buy better tackle,
// and try to earn 500 coins before the moon is up. Spots and hours change
// what bites: reed shallows at dawn, the deep channel for heavy fish, the
// moonlit cove after dark for things that glow.
//
// Controls: mouse aims · hold/release casts · click/SPACE strikes ·
// hold to reel · 1-4 spots · S shop · L logbook · H help · M mute.

import { makeRng, seedFromUrl, shotFromUrl } from './rng.js';
import { SPECIES, SPOTS, RARITY, phaseForCast, rollSpecies, rollCatch, speciesById } from './species.js';
import { TRACKS, newTackle, tierOf, nextTier, buy } from './tackle.js';
import { Fight, clamp, lerp } from './fight.js';
import { Logbook, DAY_GOAL_COINS, CASTS_PER_DAY } from './logbook.js';
import { zoneOf, ZONE_LABEL, powerForY, landingSpot, FeedingRing, BiteWait } from './cast.js';
import { W, H, CAST_AREA, drawSky, drawWater, drawSpotDressing, Ripples, Splash } from './water.js';
import { drawFish } from './fishart.js';
import { ANGLER, drawBank, drawAngler, drawLine, drawBobber } from './angler.js';
import { SoundBank } from './audio.js';
import { INK, INK_DIM, GOLD, Buttons, coin, font, meter, panel, roundRect, text, wrapText } from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

class Game {
  constructor() {
    this.seed = seedFromUrl(20261213);
    this.shot = shotFromUrl();
    this.sound = new SoundBank();
    this.buttons = new Buttons();
    this.mouse = { x: 820, y: 460, down: false };
    this.keys = new Set();
    this.t = 0;
    this.reset(this.seed);
    if (this.shot) this.stageShot(this.shot);
    this.bindInput();
    this.last = performance.now();
    requestAnimationFrame((now) => this.frame(now));
  }

  reset(seed) {
    this.seed = seed;
    this.rng = makeRng(seed);
    this.mode = 'title';           // title|aim|charge|fly|wait|fight|caught|message|dayend
    this.overlay = null;           // null|shop|log|help
    this.coins = 40;
    this.displayCoins = 40;
    this.castsUsed = 0;
    this.spot = SPOTS[1];          // Old Pier
    this.tackle = newTackle();
    this.log = new Logbook();
    this.ring = new FeedingRing(this.rng);
    this.ripples = new Ripples();
    this.splash = new Splash();
    this.aim = { x: 860, y: 470 };
    this.power = 0;
    this.powerDir = 1;
    this.lure = null;              // {x,y} while flying / waiting
    this.flyT = 0;
    this.castInfo = null;          // {zone, sweet, err}
    this.wait = null;
    this.hooked = null;            // species on the line
    this.fight = null;
    this.strikeQuality = 'good';
    this.lastCatch = null;
    this.message = null;           // {title, body, until}
    this.toast = '';
    this.toastUntil = 0;
    this.reelSpin = 0;
    this.ambientRippleT = 0;
  }

  get phase() { return phaseForCast(Math.min(this.castsUsed, CASTS_PER_DAY - 1)); }
  get castsLeft() { return CASTS_PER_DAY - this.castsUsed; }
  get gear() {
    return {
      snapAt: tierOf(this.tackle, 'line').snapAt,
      slackTime: tierOf(this.tackle, 'line').slackTime,
      tensionCalm: tierOf(this.tackle, 'rod').tensionCalm,
    };
  }

  // ------------------------------------------------------------- input
  bindInput() {
    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) / r.width * W,
        y: (e.clientY - r.top) / r.height * H,
      };
    };
    canvas.addEventListener('mousemove', (e) => {
      const p = pos(e); this.mouse.x = p.x; this.mouse.y = p.y;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.sound.unlock();
      const p = pos(e); this.mouse.x = p.x; this.mouse.y = p.y;
      this.mouse.down = true;
      this.press(p.x, p.y);
    });
    window.addEventListener('mouseup', () => {
      if (this.mouse.down) this.release();
      this.mouse.down = false;
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') e.preventDefault();
      if (e.repeat) return;
      this.sound.unlock();
      this.keys.add(e.code);
      this.key(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space') this.release();
    });
  }

  get holding() { return this.mouse.down || this.keys.has('Space'); }

  press(x, y) {
    const id = this.buttons.hit(x, y);
    if (id) { this.button(id); return; }
    if (this.overlay) return;
    if (this.mode === 'title') { this.mode = 'aim'; this.sound.ui(); return; }
    if (this.mode === 'aim') {
      this.mode = 'charge';
      this.power = 0; this.powerDir = 1;
    } else if (this.mode === 'wait') {
      this.strike();
    } else if (this.mode === 'caught' || this.mode === 'message') {
      this.advance();
    } else if (this.mode === 'dayend') {
      // buttons only
    }
  }

  release() {
    if (this.mode === 'charge' && !this.overlay) this.throwLure();
  }

  key(code) {
    if (code === 'KeyM') {
      const muted = this.sound.toggleMute();
      this.showToast(muted ? 'Sound off' : 'Sound on');
      return;
    }
    if (code === 'Escape' || code === 'KeyP') {
      if (this.overlay) this.overlay = null;
      else if (this.mode === 'aim') this.overlay = 'help';
      return;
    }
    if (this.overlay) {
      if (code === 'KeyS' && this.overlay === 'shop') this.overlay = null;
      if (code === 'KeyL' && this.overlay === 'log') this.overlay = null;
      if (code === 'KeyH' && this.overlay === 'help') this.overlay = null;
      if (this.overlay === 'shop') {
        if (code === 'Digit1') this.buyTrack('rod');
        if (code === 'Digit2') this.buyTrack('line');
        if (code === 'Digit3') this.buyTrack('lure');
      }
      return;
    }
    switch (code) {
      case 'Enter':
        if (this.mode === 'title') this.mode = 'aim';
        else if (this.mode === 'caught' || this.mode === 'message') this.advance();
        break;
      case 'Space':
        if (this.mode === 'title') this.mode = 'aim';
        else if (this.mode === 'aim') { this.mode = 'charge'; this.power = 0; this.powerDir = 1; }
        else if (this.mode === 'wait') this.strike();
        else if (this.mode === 'caught' || this.mode === 'message') this.advance();
        break;
      case 'Digit1': case 'Digit2': case 'Digit3': case 'Digit4':
        if (this.mode === 'aim') this.setSpot(SPOTS[Number(code.slice(-1)) - 1]);
        break;
      case 'KeyS': if (this.mode === 'aim') this.overlay = 'shop'; break;
      case 'KeyL': if (this.mode === 'aim' || this.mode === 'caught') this.overlay = 'log'; break;
      case 'KeyH': this.overlay = 'help'; break;
      case 'KeyR': if (this.mode === 'dayend') this.reset(this.seed + 1), this.mode = 'aim'; break;
    }
  }

  button(id) {
    this.sound.unlock();
    if (id.startsWith('spot:')) {
      if (this.mode === 'aim') this.setSpot(SPOTS.find((s) => s.id === id.slice(5)));
    } else if (id === 'shop') this.overlay = this.overlay === 'shop' ? null : 'shop';
    else if (id === 'log') this.overlay = this.overlay === 'log' ? null : 'log';
    else if (id === 'help') this.overlay = this.overlay === 'help' ? null : 'help';
    else if (id === 'mute') this.key('KeyM');
    else if (id === 'close') this.overlay = null;
    else if (id.startsWith('buy:')) this.buyTrack(id.slice(4));
    else if (id === 'start') { this.mode = 'aim'; this.sound.ui(); }
    else if (id === 'again') { this.reset(this.seed + 1); this.mode = 'aim'; }
    else if (id === 'title') { this.reset(this.seed); }
    else if (id === 'keep') this.advance();
  }

  setSpot(spot) {
    if (!spot || spot === this.spot) return;
    this.spot = spot;
    this.sound.ui();
    this.showToast(`${spot.name} — ${spot.note}`);
  }

  buyTrack(trackId) {
    const r = buy(this.tackle, this.coins, trackId);
    this.coins = r.coins;
    this.showToast(r.message);
    if (r.ok) this.sound.buy(); else this.sound.denied();
  }

  showToast(msg) { this.toast = msg; this.toastUntil = this.t + 3.2; }

  // ------------------------------------------------------------- casting
  throwLure() {
    const rod = tierOf(this.tackle, 'rod');
    const land = landingSpot(this.rng, this.aim, this.power, this.tackle.rod);
    const sweet = this.ring.contains(land.x, land.y, rod.sweet);
    this.castInfo = { ...land, sweet };
    this.lure = { x: ANGLER.x + 300, y: ANGLER.y - 190, tx: land.x, ty: land.y };
    this.flyT = 0;
    this.castsUsed += 1;
    this.mode = 'fly';
    this.sound.cast();
  }

  landLure() {
    const { x, y, zone, sweet } = this.castInfo;
    this.lure = { x, y };
    this.ripples.add(x, y, sweet ? 1.8 : 1.1);
    this.splash.burst(x, y, sweet ? 22 : 12, 0.7);
    this.sound.plop();
    this.hooked = rollSpecies(this.rng, this.spot.id, this.phase.id, zone, this.tackle.lure);
    const biteSpeed = this.spot.biteSpeed * tierOf(this.tackle, 'lure').biteSpeed;
    this.wait = new BiteWait(this.rng, { biteSpeed, sweet });
    this.mode = 'wait';
    if (sweet) this.showToast('Sweet spot! Something is already circling…');
    else if (Math.abs(this.castInfo.err) > 22) {
      this.showToast(this.castInfo.err > 0 ? 'Overshot the ring.' : 'Fell short of the ring.');
    }
  }

  strike() {
    if (!this.wait) return;
    const windowSec = tierOf(this.tackle, 'lure').strikeWindow;
    const q = this.wait.strike(windowSec);
    this.sound.strike();
    if (q === 'early') {
      this.log.missed += 1;
      this.splash.burst(this.lure.x, this.lure.y, 16, 0.8);
      this.showMessage('Too soon!', 'You struck at a nibble and scared it off. Wait for the bobber to plunge and the ring to flash.');
      this.sound.escape();
      return;
    }
    if (q === 'late') return this.missBite();
    this.strikeQuality = q;
    if (this.castInfo.sweet && q === 'good') this.strikeQuality = 'perfect';
    this.fight = new Fight(this.rng, this.hooked, this.gear, this.spot.depth);
    this.mode = 'fight';
    this.splash.burst(this.lure.x, this.lure.y, 34, 1.15);
    this.ripples.add(this.lure.x, this.lure.y, 2.2);
    this.showToast(q === 'perfect' ? 'PERFECT STRIKE! +25% value' : 'Hooked! Hold to reel — ease off when it runs.');
  }

  missBite() {
    this.log.missed += 1;
    this.showMessage('It got away…', 'The bobber plunged and you were a heartbeat late. Strike the moment it goes under.');
    this.sound.escape();
  }

  showMessage(title, body) {
    this.message = { title, body };
    this.mode = 'message';
    this.wait = null;
    this.fight = null;
  }

  landFish() {
    const result = rollCatch(this.rng, this.hooked, this.strikeQuality);
    const entry = this.log.record(result, this.phase.name, this.spot.name);
    this.lastCatch = { ...result, entry };
    this.coins += result.coins;
    this.mode = 'caught';
    this.fight = null;
    this.sound.splash(true);
    this.sound.coins(Math.min(8, 3 + result.species.rarity * 2));
    if (result.species.rarity >= 2) this.sound.fanfare();
    const fx = ANGLER.x + 150, fy = ANGLER.y - 6;
    this.splash.burst(fx, fy + 26, 40, 1.2);
    this.ripples.add(fx, fy + 30, 2.4);
  }

  advance() {
    this.message = null;
    this.lastCatch = null;
    this.lure = null;
    this.hooked = null;
    if (this.castsLeft <= 0) {
      this.mode = 'dayend';
      this.sound.fanfare();
    } else this.mode = 'aim';
  }

  // ------------------------------------------------------------- update
  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    if (!this.overlay && !this.shot) this.update(dt);
    else if (!this.shot) { this.ripples.update(dt); this.splash.update(dt); }
    this.displayCoins += (this.coins - this.displayCoins) * Math.min(1, dt * 6);
    if (Math.abs(this.coins - this.displayCoins) < 0.6) this.displayCoins = this.coins;
    this.draw();
    requestAnimationFrame((n) => this.frame(n));
  }

  update(dt) {
    this.ring.update(dt);
    this.ripples.update(dt);
    this.splash.update(dt);
    this.ambientRippleT -= dt;
    if (this.ambientRippleT <= 0) {
      this.ambientRippleT = this.rng.range(0.5, 1.4);
      this.ripples.add(this.rng.range(430, 1220), this.rng.range(340, 640), 0.55);
    }

    if (this.mode === 'aim' || this.mode === 'charge') {
      this.aim.x = clamp(this.mouse.x, CAST_AREA.x0, CAST_AREA.x1);
      this.aim.y = clamp(this.mouse.y, CAST_AREA.y0, CAST_AREA.y1);
    }
    if (this.mode === 'charge') {
      this.power += this.powerDir * dt * 95;
      if (this.power >= 100) { this.power = 100; this.powerDir = -1; }
      if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
    }
    if (this.mode === 'fly') {
      this.flyT += dt / 0.72;
      const k = Math.min(1, this.flyT);
      const sx = ANGLER.x + 300, sy = ANGLER.y - 190;
      this.lure.x = lerp(sx, this.castInfo.x, k);
      this.lure.y = lerp(sy, this.castInfo.y, k) - Math.sin(k * Math.PI) * 150;
      if (k >= 1) this.landLure();
    }
    if (this.mode === 'wait' && this.wait) {
      this.wait.update(dt);
      for (const ev of this.wait.events.splice(0)) {
        if (ev === 'nibble') {
          this.sound.nibble();
          this.ripples.add(this.lure.x, this.lure.y, 0.8);
        } else if (ev === 'bite') {
          this.sound.bite();
          this.splash.burst(this.lure.x, this.lure.y, 30, 1.1);
          this.ripples.add(this.lure.x, this.lure.y, 2.4, '255,217,122');
        }
      }
      const windowSec = tierOf(this.tackle, 'lure').strikeWindow;
      if (this.wait.state === 'biting' && this.wait.biteT > windowSec + 0.3) this.missBite();
    }
    if (this.mode === 'fight' && this.fight) {
      const reeling = this.holding;
      if (reeling) {
        this.reelSpin += dt * 14;
        this.sound.reelClick(this.fight.tension);
        if (this.fight.tensionFrac > 0.82 && this.rng.chance(dt * 3)) this.sound.creak();
      }
      const outcome = this.fight.update(dt, reeling);
      for (const ev of this.fight.events.splice(0)) {
        const fp = this.fishPos();
        if (ev === 'leap') this.splash.burst(fp.x, fp.y + 90, 26, 1);
        if (ev === 'run') this.ripples.add(fp.x, fp.y + 8, 1.6);
      }
      if (outcome === 'caught') this.landFish();
      else if (outcome === 'snapped') {
        this.log.snapped += 1;
        this.sound.snap();
        this.showMessage('The line snapped!',
          `The ${this.hooked.name} was too much for your ${tierOf(this.tackle, 'line').name}. Ease off while it runs — or buy stronger line.`);
      } else if (outcome === 'escaped') {
        this.log.escaped += 1;
        this.sound.escape();
        this.showMessage('It shook the hook!',
          `Too much slack and the ${this.hooked.name} was gone. Keep some tension on the line at all times.`);
      }
    }
  }

  // Where the hooked fish is on screen, from fight distance.
  fishPos() {
    if (!this.fight || !this.lure) return { x: 800, y: 480, size: 120 };
    const f = this.fight;
    const frac = f.distance / f.maxDistance; // 1 far, 0 at the pier
    const x = lerp(ANGLER.x + 190, this.lure.x, Math.pow(frac, 0.8));
    const surfY = lerp(548, this.lure.y, frac);
    let y = surfY;
    let rot = 0;
    if (f.mood === 'leap') {
      y -= Math.sin(f.leapPhase * Math.PI) * 138;
      rot = Math.cos(f.leapPhase * Math.PI) * -0.65;
    }
    const size = lerp(150, 92, frac) * (0.8 + this.hooked.look.len * 0.22);
    return { x, y, size, rot, surfY };
  }

  // ------------------------------------------------------------- drawing
  draw() {
    const phase = this.phase;
    this.buttons.begin(this.mouse);
    drawSky(ctx, phase.id, this.t);
    drawWater(ctx, phase.id, this.t);
    this.drawFeedingRing();
    this.drawUnderwaterShadow();
    drawSpotDressing(ctx, this.spot.id, phase.id, this.t);
    this.ripples.draw(ctx);
    drawBank(ctx, phase.id);

    const bend = this.mode === 'fight' && this.fight
      ? clamp(this.fight.tensionFrac, 0, 1) : this.mode === 'charge' ? 0.25 : 0.05;
    const castLean = this.mode === 'fly' ? Math.sin(Math.min(1, this.flyT) * Math.PI) : 0;
    const tip = drawAngler(ctx, {
      bend, castLean, reelSpin: this.reelSpin, t: this.t, phaseId: phase.id,
    });

    this.drawLineAndLure(tip);
    this.splash.draw(ctx);
    if (this.mode === 'caught' && this.lastCatch) this.drawCaughtFishOnPier();

    this.drawHud();
    this.drawBottomBar();

    if (this.mode === 'title') this.drawTitle();
    if (this.mode === 'fight') this.drawFightHud();
    if (this.mode === 'wait') this.drawWaitHud();
    if (this.mode === 'charge') this.drawPowerMeter();
    if (this.mode === 'caught') this.drawCatchCard();
    if (this.mode === 'message') this.drawMessageCard();
    if (this.mode === 'dayend') this.drawDayEnd();
    if (this.overlay === 'shop') this.drawShop();
    if (this.overlay === 'log') this.drawLog();
    if (this.overlay === 'help') this.drawHelp();
    if (this.toast && this.t < this.toastUntil && !this.overlay) this.drawToast();
  }

  drawFeedingRing() {
    if (!['aim', 'charge'].includes(this.mode) || this.overlay) return;
    const r = tierOf(this.tackle, 'rod').sweet;
    const pulse = 1 + Math.sin(this.t * 2.6) * 0.05;
    ctx.strokeStyle = 'rgba(255,217,122,.95)';
    ctx.lineWidth = 3.4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.ellipse(this.ring.x, this.ring.y, r * pulse, r * 0.385 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,217,122,.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(this.ring.x, this.ring.y, r * 0.55, r * 0.21, 0, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, 'feeding ring', this.ring.x, this.ring.y - r * 0.385 - 14,
      { size: 16, color: GOLD, align: 'center' });
  }

  drawUnderwaterShadow() {
    if (this.mode !== 'wait' || !this.hooked || !this.lure) return;
    const a = this.t * 0.9;
    const x = this.lure.x + Math.cos(a) * 52;
    const y = this.lure.y + 20 + Math.sin(a * 1.3) * 9;
    drawFish(ctx, this.hooked, x, y, 86, {
      dir: Math.cos(a) > 0 ? -1 : 1, alpha: 0.34, silhouette: true,
    });
  }

  drawLineAndLure(tip) {
    if ((this.mode === 'aim' || this.mode === 'charge') && !this.overlay) {
      // Aim ring + dotted guide.
      const { x, y } = this.aim;
      ctx.strokeStyle = 'rgba(255,255,255,.95)';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(x, y, 30, 12, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y, 7, 3.4, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.setLineDash([3, 9]);
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + x) / 2, Math.min(tip.y, y) - 130, x, y);
      ctx.stroke();
      ctx.setLineDash([]);
      const need = Math.round(powerForY(y));
      text(ctx, `${ZONE_LABEL[zoneOf(y)]} · power ≈ ${need}`, x, y + 34,
        { size: 17, align: 'center', color: INK });
      return;
    }
    if (!this.lure) return;
    if (this.mode === 'fly') {
      drawLine(ctx, tip, this.lure, { sag: 0.25 });
      ctx.fillStyle = '#ffd97a';
      ctx.beginPath(); ctx.arc(this.lure.x, this.lure.y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d93a2e';
      ctx.beginPath(); ctx.arc(this.lure.x, this.lure.y - 5, 4, 0, Math.PI * 2); ctx.fill();
      return;
    }
    if (this.mode === 'wait') {
      const dip = this.wait ? this.wait.bobberDip : 0;
      const top = drawBobber(ctx, this.lure.x, this.lure.y, dip, this.t);
      drawLine(ctx, tip, top, { sag: dip > 0.5 ? 0.06 : 0.5, heat: dip > 0.5 ? 0.7 : 0 });
      if (this.wait && this.wait.state === 'biting') {
        const pulse = 1 + Math.sin(this.t * 14) * 0.12;
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(this.lure.x, this.lure.y, 52 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      return;
    }
    if (this.mode === 'fight' && this.fight) {
      const fp = this.fishPos();
      const mouth = { x: fp.x - this.hooked.look.len * fp.size * 0.5, y: fp.y };
      // Wake behind a running fish.
      if (this.fight.mood === 'run') {
        ctx.strokeStyle = 'rgba(255,255,255,.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fp.x + 40, fp.surfY + 6);
        ctx.quadraticCurveTo(fp.x + 110, fp.surfY + 16, fp.x + 180, fp.surfY + 4);
        ctx.stroke();
      }
      drawFish(ctx, this.hooked, fp.x, fp.y, fp.size, {
        dir: -1, flop: fp.rot + Math.sin(this.t * 9) * 0.06,
      });
      drawLine(ctx, tip, mouth, {
        sag: clamp(0.55 - this.fight.tensionFrac * 0.6, 0, 0.6),
        heat: clamp((this.fight.tensionFrac - 0.62) / 0.38, 0, 1),
      });
    }
  }

  drawCaughtFishOnPier() {
    const s = this.lastCatch.species;
    const flop = Math.sin(this.t * 7) * 0.16;
    drawFish(ctx, s, ANGLER.x + 150, ANGLER.y - 16 + Math.abs(Math.sin(this.t * 7)) * -7,
      96, { dir: 1, flop });
  }

  drawHud() {
    panel(ctx, 0, -14, W, 74, { radius: 0 });
    text(ctx, 'MOONLIT TIDE', 22, 24, { size: 25, color: GOLD });
    text(ctx, `${this.phase.name} ${this.phase.clock} · ${this.spot.name}`, 24, 48,
      { size: 16, color: INK_DIM, weight: 'normal' });

    coin(ctx, 408, 30, 13);
    text(ctx, `${Math.round(this.displayCoins)}`, 430, 31, { size: 27 });
    text(ctx, 'coins', 430, 52, { size: 13, color: INK_DIM, weight: 'normal' });

    text(ctx, `Fish caught: ${this.log.count}`, 560, 31, { size: 22 });
    text(ctx, `earned ${this.log.coinsEarned} today`, 560, 52,
      { size: 13, color: INK_DIM, weight: 'normal' });

    text(ctx, `Casts left: ${this.castsLeft}`, 782, 31, { size: 22 });
    for (let i = 0; i < CASTS_PER_DAY; i++) {
      ctx.fillStyle = i < this.castsLeft ? GOLD : 'rgba(255,255,255,.22)';
      ctx.beginPath();
      ctx.arc(786 + i * 15, 52, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    text(ctx, `Goal: earn ${DAY_GOAL_COINS}`, 1052, 24, { size: 18, align: 'left' });
    meter(ctx, 1052, 38, 206, 15, this.log.coinsEarned / DAY_GOAL_COINS,
      { from: '#e8a91c', to: GOLD });
  }

  drawBottomBar() {
    panel(ctx, 0, H - 58, W, 72, { radius: 0 });
    const canSpot = this.mode === 'aim' && !this.overlay;
    SPOTS.forEach((s, i) => {
      this.buttons.add(ctx, `spot:${s.id}`, 16 + i * 176, H - 48, 166, 38,
        `${s.key} ${s.name}`, { size: 16, active: s === this.spot, disabled: !canSpot && s !== this.spot });
    });
    this.buttons.add(ctx, 'shop', 736, H - 48, 104, 38, 'Shop (S)', { size: 17, active: this.overlay === 'shop' });
    this.buttons.add(ctx, 'log', 850, H - 48, 118, 38, 'Logbook (L)', { size: 17, active: this.overlay === 'log' });
    this.buttons.add(ctx, 'help', 978, H - 48, 104, 38, 'Help (H)', { size: 17, active: this.overlay === 'help' });
    this.buttons.add(ctx, 'mute', 1092, H - 48, 104, 38,
      this.sound.muted ? 'Muted (M)' : 'Sound (M)', { size: 17 });
    const hints = {
      title: 'Click to start your day on the lake',
      aim: 'Aim with the mouse · HOLD to charge the cast, release to throw',
      charge: 'Release to throw — match the power the ring asks for!',
      fly: '…',
      wait: 'Watch the bobber… strike (click / SPACE) the moment it plunges!',
      fight: 'HOLD to reel · release to ease off while it runs · mind the tension!',
      caught: 'Click to keep fishing',
      message: 'Click to keep fishing',
      dayend: 'The moon is up — the day is done',
    };
    text(ctx, hints[this.mode] || '', W / 2, H - 66, { size: 18, align: 'center', color: INK });
  }

  drawTitle() {
    panel(ctx, 330, 118, 620, 392);
    text(ctx, 'MOONLIT TIDE', W / 2, 176, { size: 58, align: 'center', color: GOLD });
    text(ctx, 'one day · fourteen casts · five hundred coins', W / 2, 218,
      { size: 20, align: 'center', color: INK_DIM, weight: 'normal' });
    wrapText(ctx,
      'Fish the reed shallows at dawn, the deep channel for heavy fish, and the moonlit cove after dark. ' +
      'Aim, charge the throw, strike on the plunge — then fight: reel while it rests, ease off while it runs, ' +
      'and never let the line go slack. Sell your catch, buy better tackle, fill the logbook.',
      640, 262, 508, { size: 19, lineH: 27, align: 'center' });
    this.buttons.add(ctx, 'start', W / 2 - 130, 408, 260, 56, 'Start fishing', { size: 24 });
    text(ctx, `seed ${this.seed} · mouse + keyboard · sound on first click`, W / 2, 488,
      { size: 15, align: 'center', color: INK_DIM, weight: 'normal' });
  }

  drawPowerMeter() {
    const x = 440, y = 96, w = 400;
    panel(ctx, x - 18, y - 34, w + 36, 86);
    text(ctx, 'CAST POWER', x, y - 12, { size: 17, color: INK_DIM });
    const need = powerForY(this.aim.y);
    meter(ctx, x, y + 4, w, 24, this.power / 100, { from: '#57c785', to: '#e05252' });
    // The power the aim point asks for, as a gold tick.
    const nx = x + (need / 100) * w;
    ctx.fillStyle = GOLD;
    ctx.fillRect(nx - 2.5, y - 2, 5, 36);
    text(ctx, `${Math.round(this.power)}`, x + w + 6, y + 16, { size: 22 });
    text(ctx, 'gold tick = perfect throw', x, y + 44, { size: 14, color: INK_DIM, weight: 'normal' });
  }

  drawWaitHud() {
    if (!this.wait) return;
    if (this.wait.state === 'biting') {
      const windowSec = tierOf(this.tackle, 'lure').strikeWindow;
      const left = clamp(1 - this.wait.biteT / windowSec, 0, 1);
      panel(ctx, 470, 84, 340, 92);
      text(ctx, 'STRIKE!', W / 2, 116, { size: 44, align: 'center', color: GOLD });
      meter(ctx, 510, 146, 260, 14, left, { from: '#e05252', to: GOLD });
    } else if (this.wait.nibbleT > 0) {
      text(ctx, '…a nibble. Not yet.', W / 2, 104, { size: 22, align: 'center', color: INK });
    } else {
      text(ctx, 'Waiting for a bite…', W / 2, 104,
        { size: 20, align: 'center', color: 'rgba(244,236,216,.85)' });
    }
  }

  drawFightHud() {
    const f = this.fight;
    if (!f) return;
    panel(ctx, 356, 74, 568, 128);
    text(ctx, `${this.hooked.name} · ${RARITY[this.hooked.rarity].name}`,
      380, 100, { size: 21, color: RARITY[this.hooked.rarity].color });
    const moodText = {
      calm: 'It is swimming steady — reel!',
      run: "IT'S RUNNING — ease off!",
      leap: "IT'S LEAPING — ease off!",
      tired: 'It is tiring — crank it in!',
    }[f.mood];
    text(ctx, moodText, 900, 100, { size: 18, align: 'right',
      color: f.mood === 'run' || f.mood === 'leap' ? '#ff9a7a' : '#9fe8b8' });

    text(ctx, 'LINE TENSION', 380, 130, { size: 15, color: INK_DIM });
    meter(ctx, 380, 142, 520, 22, clamp(f.tensionFrac, 0, 1),
      { from: '#57c785', to: '#e05252' });
    // Slack danger zone at the left end.
    ctx.fillStyle = 'rgba(111,195,255,.85)';
    ctx.fillRect(382, 144, 520 * (9 / f.gear.snapAt), 18);
    if (f.slackT > 0.25) {
      text(ctx, 'TOO SLACK — it will shake the hook!', W / 2, 182,
        { size: 18, align: 'center', color: '#6fc3ff' });
    } else if (f.tensionFrac > 0.85) {
      text(ctx, 'LINE SINGING — release or it snaps!', W / 2, 182,
        { size: 18, align: 'center', color: '#ff9a7a' });
    }
    text(ctx, 'Fish stamina', 380, 182, { size: 14, color: INK_DIM, weight: 'normal' });
    meter(ctx, 478, 174, 180, 13, f.staminaFrac, { from: '#6fc3ff' });
    text(ctx, `${f.distance.toFixed(0)} m out`, 900, 182,
      { size: 16, align: 'right', color: INK_DIM });
  }

  drawCatchCard() {
    const c = this.lastCatch;
    if (!c) return;
    const s = c.species;
    panel(ctx, 300, 120, 680, 430);
    text(ctx, c.trophy ? 'TROPHY CATCH!' : 'CAUGHT!', 500, 162,
      { size: 34, align: 'center', color: GOLD });
    drawFish(ctx, s, 505, 252, 172, { dir: 1, flop: Math.sin(this.t * 3) * 0.05 });
    text(ctx, s.name, 500, 338, { size: 34, align: 'center' });
    text(ctx, `${RARITY[s.rarity].name} · ${c.kg.toFixed(2)} kg`, 500, 372,
      { size: 21, align: 'center', color: RARITY[s.rarity].color });
    coin(ctx, 446, 410, 14);
    text(ctx, `+${c.coins} coins${this.strikeQuality === 'perfect' ? '  (perfect strike!)' : ''}`,
      468, 411, { size: 25 });
    wrapText(ctx, s.blurb, 500, 446, 288, { size: 16, lineH: 21, align: 'center' });
    this.buttons.add(ctx, 'keep', 400, 492, 200, 44,
      this.castsLeft > 0 ? 'Keep fishing' : 'See the day', { size: 20 });

    // Today's log beside the fish: what the day is worth so far.
    ctx.strokeStyle = 'rgba(244,236,216,.25)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(672, 146); ctx.lineTo(672, 524); ctx.stroke();
    text(ctx, "TODAY'S LOG", 696, 162, { size: 19, color: GOLD });
    const rows = this.log.entries.slice(-7).reverse();
    rows.forEach((e, i) => {
      const y = 196 + i * 34;
      text(ctx, e.name, 696, y, { size: 17, color: RARITY[e.rarity].color });
      text(ctx, `${e.kg.toFixed(2)}kg  +${e.coins}`, 956, y, { size: 16, align: 'right' });
    });
    text(ctx, `${this.log.count} fish · earned ${this.log.coinsEarned} · goal ${DAY_GOAL_COINS}`,
      696, 448, { size: 17 });
    meter(ctx, 696, 468, 260, 15, this.log.coinsEarned / DAY_GOAL_COINS,
      { from: '#e8a91c', to: GOLD });
    text(ctx, `${this.castsLeft} casts left · ${this.phase.name}`, 696, 504,
      { size: 16, color: INK_DIM, weight: 'normal' });
  }

  drawMessageCard() {
    if (!this.message) return;
    panel(ctx, 390, 196, 500, 240);
    text(ctx, this.message.title, W / 2, 248, { size: 36, align: 'center', color: '#ff9a7a' });
    wrapText(ctx, this.message.body, 640, 292, 408,
      { size: 19, lineH: 26, align: 'center' });
    this.buttons.add(ctx, 'keep', W / 2 - 100, 368, 200, 44,
      this.castsLeft > 0 ? 'Cast again' : 'See the day', { size: 20 });
  }

  drawShop() {
    panel(ctx, 210, 92, 860, 512);
    text(ctx, 'TACKLE SHOP', 250, 132, { size: 34, color: GOLD });
    coin(ctx, 880, 132, 14);
    text(ctx, `${this.coins} coins`, 904, 133, { size: 26 });
    text(ctx, 'Gear changes the cast, the fight and the odds — buy between casts.',
      250, 164, { size: 17, color: INK_DIM, weight: 'normal' });

    TRACKS.forEach((track, i) => {
      const x = 250 + i * 272;
      const cur = tierOf(this.tackle, track.id);
      const next = nextTier(this.tackle, track.id);
      panel(ctx, x, 190, 252, 300, { fill: 'rgba(24,40,64,.92)' });
      text(ctx, track.name.toUpperCase(), x + 126, 218,
        { size: 17, align: 'center', color: INK_DIM });
      this.drawGearIcon(track.icon, x + 126, 268);
      text(ctx, cur.name, x + 126, 322, { size: 21, align: 'center' });
      // Tier pips.
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = k <= this.tackle[track.id] ? GOLD : 'rgba(255,255,255,.2)';
        ctx.beginPath(); ctx.arc(x + 86 + k * 27, 348, 7, 0, Math.PI * 2); ctx.fill();
      }
      wrapText(ctx, track.blurb, x + 126, 376, 212,
        { size: 15, lineH: 19, align: 'center' });
      if (next) {
        this.buttons.add(ctx, `buy:${track.id}`, x + 26, 424, 200, 46,
          `${next.name} · ${next.price}`, {
            size: 17, disabled: this.coins < next.price,
          });
      } else {
        text(ctx, 'Finest on the lake', x + 126, 447,
          { size: 17, align: 'center', color: GOLD });
      }
    });

    const best = this.log.best;
    text(ctx,
      `Today so far: ${this.log.count} fish · earned ${this.log.coinsEarned} coins` +
      (best ? ` · best ${best.name} ${best.kg.toFixed(2)} kg` : '') +
      ` · ${this.castsLeft} casts left`,
      W / 2, 530, { size: 18, align: 'center' });
    this.buttons.add(ctx, 'close', W / 2 - 90, 550, 180, 42, 'Back to fishing', { size: 18 });
  }

  drawGearIcon(icon, x, y) {
    ctx.save();
    ctx.translate(x, y);
    if (icon === 'rod') {
      ctx.strokeStyle = '#c9a35e';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-58, 34);
      ctx.quadraticCurveTo(6, -6, 62, -40);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(244,236,216,.8)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(62, -40);
      ctx.quadraticCurveTo(70, 6, 52, 34);
      ctx.stroke();
      ctx.fillStyle = '#d93a2e';
      ctx.beginPath(); ctx.arc(52, 36, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2c3444';
      ctx.beginPath(); ctx.arc(-40, 28, 11, 0, Math.PI * 2); ctx.fill();
    } else if (icon === 'line') {
      ctx.strokeStyle = '#bfe3ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const px = -62 + i * 3.1;
        const py = Math.sin(i * 0.55) * 22;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.strokeStyle = '#8a6d2f';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.stroke();
    } else {
      // A spoon lure with a treble hook.
      const g = ctx.createLinearGradient(-20, -34, 20, 34);
      g.addColorStop(0, '#ffe9a8'); g.addColorStop(0.5, '#e8a91c'); g.addColorStop(1, '#b97a10');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, -6, 21, 36, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d93a2e';
      ctx.beginPath(); ctx.arc(-6, -26, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c9d2de';
      ctx.lineWidth = 3.4;
      for (const a of [-0.7, 0, 0.7]) {
        ctx.beginPath();
        ctx.moveTo(4, 28);
        ctx.quadraticCurveTo(4 + Math.sin(a) * 22, 44, 4 + Math.sin(a) * 30, 34);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawLog() {
    panel(ctx, 150, 84, 980, 536);
    text(ctx, 'LOGBOOK', 190, 122, { size: 32, color: GOLD });
    text(ctx, `${this.log.variety} of ${SPECIES.length} species · ${this.log.count} fish · earned ${this.log.coinsEarned} coins`,
      1090, 122, { size: 19, align: 'right' });
    const rows = this.log.panelRows();
    rows.forEach((row, i) => {
      const col = i % 2;
      const x = 196 + col * 486;
      const y = 168 + Math.floor(i / 2) * 58;
      if (row.caught) {
        drawFish(ctx, row.species, x + 52, y, 74, { dir: 1 });
        text(ctx, row.species.name, x + 118, y - 11,
          { size: 20, color: RARITY[row.species.rarity].color });
        text(ctx, `${row.rarityName} · x${row.count} · best ${row.bestKg.toFixed(2)} kg · +${row.coins}`,
          x + 118, y + 15, { size: 15, color: INK_DIM, weight: 'normal' });
      } else {
        drawFish(ctx, row.species, x + 52, y, 74, { dir: 1, silhouette: true, alpha: 0.5 });
        text(ctx, '? ? ?', x + 118, y - 11, { size: 20, color: INK_DIM });
        text(ctx, `${row.rarityName} · not caught yet — try other spots & hours`,
          x + 118, y + 15, { size: 15, color: INK_DIM, weight: 'normal' });
      }
    });
    this.buttons.add(ctx, 'close', W / 2 - 90, 566, 180, 42, 'Close logbook', { size: 18 });
  }

  drawHelp() {
    panel(ctx, 290, 96, 700, 512);
    text(ctx, 'HOW TO FISH', W / 2, 138, { size: 34, align: 'center', color: GOLD });
    const lines = [
      ['1 · Aim & cast', 'Mouse aims the ring. HOLD to charge power, release to throw. The gold tick is the perfect throw; land in the dashed feeding ring for a sweet spot.'],
      ['2 · Strike', 'Nibbles tease — do not strike. When the bobber plunges and STRIKE! flashes, click or press SPACE fast. A perfect strike adds 25% value.'],
      ['3 · Fight', 'HOLD to reel, release to ease off. Reel while it rests, give line while it runs or leaps. Tension pinned high snaps the line; tension near zero lets it shake the hook.'],
      ['4 · Spots & hours', 'Keys 1-4 move between Reed Shallows, Old Pier, Deep Channel and Moonlit Cove. Dawn, day, dusk and night each bring different fish.'],
      ['5 · Gear & goal', 'Spend coins in the shop (S): rod = control, line = strength, lure = rarer fish. Earn 500 coins in 14 casts to win the day. L = logbook, M = mute.'],
    ];
    let y = 182;
    for (const [head, body] of lines) {
      text(ctx, head, 340, y, { size: 20, color: GOLD });
      y = wrapText(ctx, body, 340, y + 26, 600, { size: 17, lineH: 22 }) + 12;
    }
    this.buttons.add(ctx, 'close', W / 2 - 90, 548, 180, 42, 'Back', { size: 18 });
  }

  drawDayEnd() {
    const s = this.log.score(this.coins);
    panel(ctx, 330, 92, 620, 528);
    text(ctx, s.goalMet ? 'A GOLDEN DAY!' : 'THE MOON IS UP', W / 2, 140,
      { size: 40, align: 'center', color: GOLD });
    text(ctx, s.goalMet
      ? `You earned ${s.coinsEarned} coins — past the ${DAY_GOAL_COINS} goal. The lake salutes you.`
      : `You earned ${s.coinsEarned} of ${DAY_GOAL_COINS} coins. The big ones are still out there.`,
      W / 2, 178, { size: 18, align: 'center', color: INK_DIM, weight: 'normal' });

    const best = this.log.best;
    const rarest = this.log.rarest();
    const rows = [
      ['Fish caught', `${this.log.count} (${this.log.variety} species)`],
      ['Coins earned', `${s.coinsEarned}`],
      ['Variety bonus', `+${s.varietyBonus}`],
      ['Trophy bonus', `+${s.trophyBonus}`],
      ['Biggest fish', best ? `${best.name}, ${best.kg.toFixed(2)} kg (+${s.bestBonus})` : 'none'],
      ['Rarest catch', rarest ? `${rarest.name} (${RARITY[rarest.rarity].name})` : 'none'],
      ['Lost fish', `${this.log.escaped} escaped · ${this.log.snapped} snapped · ${this.log.missed} missed`],
    ];
    rows.forEach(([k, v], i) => {
      const y = 224 + i * 36;
      text(ctx, k, 420, y, { size: 20, color: INK_DIM });
      text(ctx, v, 860, y, { size: 20, align: 'right' });
    });
    ctx.strokeStyle = 'rgba(244,236,216,.3)';
    ctx.beginPath(); ctx.moveTo(420, 486); ctx.lineTo(860, 486); ctx.stroke();
    text(ctx, 'SCORE', 420, 518, { size: 24, color: GOLD });
    text(ctx, `${s.total}`, 790, 518, { size: 34, align: 'right' });
    text(ctx, s.grade, 856, 518, { size: 44, align: 'right', color: GOLD });
    this.buttons.add(ctx, 'again', W / 2 - 210, 552, 200, 48, 'Fish tomorrow (R)', { size: 19 });
    this.buttons.add(ctx, 'title', W / 2 + 10, 552, 200, 48, 'Title', { size: 19 });
  }

  drawToast() {
    ctx.font = font(19);
    const w = Math.min(980, ctx.measureText(this.toast).width + 44);
    panel(ctx, W / 2 - w / 2, 66, w, 42, { fill: 'rgba(16,28,46,.82)' });
    text(ctx, this.toast, W / 2, 88, { size: 19, align: 'center' });
  }

  // ------------------------------------------------- screenshot staging
  // ?shot=fight|cast|catch|shop pins a representative, honest game state
  // (real species, real HUD numbers) so the entry screenshots are renders
  // of the game itself at its best moments.
  stageShot(name) {
    const seedLog = (rows) => {
      for (const [id, kg, coins] of rows) {
        const s = speciesById(id);
        this.log.entries.push({
          speciesId: id, name: s.name, rarity: s.rarity, kg, coins,
          trophy: false, phase: 'Day', spot: 'Old Pier',
        });
        this.log.coinsEarned += coins;
        if (!this.log.best || kg > this.log.best.kg) {
          this.log.best = this.log.entries[this.log.entries.length - 1];
        }
      }
    };
    if (name === 'fight') {
      seedLog([['perch', 0.62, 12], ['bass', 1.84, 46], ['bream', 1.12, 18],
               ['trout', 1.05, 36], ['carp', 3.4, 65], ['pike', 2.6, 70],
               ['catfish', 3.9, 71]]);
      this.coins = 198; this.displayCoins = 198;
      this.castsUsed = 9; // dusk
      this.spot = SPOTS[1];
      this.tackle = { rod: 1, line: 1, lure: 1 };
      this.hooked = speciesById('bass');
      this.lure = { x: 880, y: 452 };
      this.castInfo = { x: 880, y: 452, zone: 'mid', sweet: true, err: 2 };
      this.fight = new Fight(this.rng, this.hooked, this.gear, this.spot.depth);
      this.fight.distance = this.fight.maxDistance * 0.46;
      this.fight.tension = this.gear.snapAt * 0.74;
      this.fight.mood = 'leap';
      this.fight.leapPhase = 0.52;
      this.fight.stamina = this.fight.maxStamina * 0.58;
      this.mode = 'fight';
      this.splash.burst(672, 508, 34, 1.15);
      this.ripples.add(672, 512, 2.2);
      // Pre-age the splash so the frozen frame shows droplets mid-flight.
      for (let i = 0; i < 16; i++) { this.splash.update(0.02); this.ripples.update(0.02); }
    } else if (name === 'cast') {
      seedLog([['roach', 0.44, 6], ['perch', 0.71, 9]]);
      this.coins = 55; this.displayCoins = 55;
      this.castsUsed = 2; // dawn
      this.spot = SPOTS[0];
      this.ring.x = 880; this.ring.y = 452;
      this.aim = { x: 880, y: 452 };
      this.mouse = { x: 880, y: 452, down: true };
      this.power = 58;
      this.mode = 'charge';
    } else if (name === 'catch') {
      seedLog([['minnow', 0.18, 3], ['perch', 0.66, 9], ['koi', 1.84, 71],
               ['bream', 1.3, 15], ['trout', 0.92, 25], ['bass', 2.1, 43]]);
      this.coins = 206; this.displayCoins = 206;
      this.castsUsed = 11; // night in the cove
      this.spot = SPOTS[3];
      const s = speciesById('koi');
      this.lastCatch = {
        species: s, kg: 1.84, coins: 71, trophy: false,
        entry: this.log.entries[2],
      };
      this.strikeQuality = 'perfect';
      this.mode = 'caught';
    } else if (name === 'shop') {
      seedLog([['perch', 0.62, 12], ['carp', 3.4, 65], ['bass', 1.84, 46],
               ['pike', 2.6, 70], ['trout', 1.05, 36], ['catfish', 3.9, 71],
               ['sturgeon', 7.8, 147]]);
      this.coins = 382; this.displayCoins = 382;
      this.castsUsed = 8; // dusk
      this.spot = SPOTS[2];
      this.tackle = { rod: 1, line: 0, lure: 1 };
      this.mode = 'aim';
      this.overlay = 'shop';
    } else if (name === 'title') {
      this.mode = 'title';
    }
    this.t = 4.2; // a pleasing, fixed moment for water and clouds
  }
}

new Game();
