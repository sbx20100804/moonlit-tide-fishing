// water.js — the painted lake: sky by hour, layered hills, animated water,
// reeds, pier posts and splash particles. Everything is canvas paths and
// gradients drawn fresh each frame; there are no image assets.
//
// Scene geometry (1280x720): the waterline sits at y=302, the angler stands
// on the bank/pier at the left, and castable water fills x 380..1240,
// y 330..650. Near water is low on screen (big, close), far water hugs the
// horizon — that vertical distance is the casting game.

export const W = 1280;
export const H = 720;
export const WATERLINE = 302;
export const CAST_AREA = { x0: 400, x1: 1230, y0: 336, y1: 648 };

export const PALETTES = {
  dawn:  { skyTop: '#3d4a7a', skyMid: '#c97b6b', skyLow: '#f7c98b', sun: '#ffe3a3',
           sunX: 980, sunY: 268, hillFar: '#5a5f8a', hillNear: '#3c4a63',
           waterTop: '#7d7fae', waterLow: '#2c3e63', glitter: '#ffd9a0', dark: 0.25 },
  day:   { skyTop: '#4a90c9', skyMid: '#8fc7e8', skyLow: '#dff2f7', sun: '#fff6cf',
           sunX: 1020, sunY: 96, hillFar: '#7ba889', hillNear: '#4d7a5c',
           waterTop: '#5fa8c9', waterLow: '#1f5a7d', glitter: '#eafcff', dark: 0 },
  dusk:  { skyTop: '#2e2a5e', skyMid: '#9c4a6e', skyLow: '#f0915c', sun: '#ffb37a',
           sunX: 930, sunY: 282, hillFar: '#4a3f6e', hillNear: '#2f2c4e',
           waterTop: '#6e5a8a', waterLow: '#232a52', glitter: '#ffb37a', dark: 0.4 },
  night: { skyTop: '#0a1230', skyMid: '#1b2a52', skyLow: '#33507a', sun: '#f4f1de',
           sunX: 1000, sunY: 104, hillFar: '#22345c', hillNear: '#16233f',
           waterTop: '#2c4a74', waterLow: '#0d1d38', glitter: '#dfe9ff', dark: 0.65 },
};

function grad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

// Deterministic pseudo-random from an integer, for stars/trees that must not
// shimmer between frames.
function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawSky(ctx, phaseId, t) {
  const p = PALETTES[phaseId];
  ctx.fillStyle = grad(ctx, 0, WATERLINE, [[0, p.skyTop], [0.62, p.skyMid], [1, p.skyLow]]);
  ctx.fillRect(0, 0, W, WATERLINE + 2);

  if (phaseId === 'night' || phaseId === 'dusk') {
    ctx.fillStyle = '#ffffff';
    const n = phaseId === 'night' ? 150 : 55;
    for (let i = 0; i < n; i++) {
      const x = hash(i * 3 + 1) * W;
      const y = hash(i * 7 + 2) * 240;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.8 + i));
      ctx.globalAlpha = tw * (phaseId === 'night' ? 0.95 : 0.5);
      ctx.fillRect(x, y, hash(i) > 0.85 ? 2.4 : 1.4, 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // Sun by day, moon by night — the cove's namesake.
  const glow = ctx.createRadialGradient(p.sunX, p.sunY, 4, p.sunX, p.sunY, 130);
  glow.addColorStop(0, p.sun + 'cc');
  glow.addColorStop(1, p.sun + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(p.sunX - 140, p.sunY - 140, 280, 280);
  ctx.fillStyle = p.sun;
  ctx.beginPath(); ctx.arc(p.sunX, p.sunY, phaseId === 'night' ? 34 : 30, 0, Math.PI * 2); ctx.fill();
  if (phaseId === 'night') {
    ctx.fillStyle = 'rgba(180,190,215,.5)';
    for (const [dx, dy, r] of [[-10, -6, 7], [12, 8, 5], [4, -14, 4], [-16, 12, 4]]) {
      ctx.beginPath(); ctx.arc(p.sunX + dx, p.sunY + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Slow clouds, tinted by the hour.
  ctx.fillStyle = phaseId === 'day' ? 'rgba(255,255,255,.85)'
    : phaseId === 'night' ? 'rgba(40,55,95,.55)' : 'rgba(255,205,180,.55)';
  for (let i = 0; i < 5; i++) {
    const cx = ((hash(i * 13) * 1400 + t * (4 + i * 1.6)) % 1500) - 110;
    const cy = 42 + hash(i * 29) * 120;
    const s = 0.7 + hash(i * 7) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * s, cy + 5 * s, 52 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * s, cy + 6 * s, 46 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two hill ridges with a pine fringe.
  ridge(ctx, WATERLINE, 150, p.hillFar, 5, t);
  ridge(ctx, WATERLINE, 86, p.hillNear, 11, t);
}

function ridge(ctx, baseY, height, color, seed, t) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - height * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.0016 + seed)))
      - Math.sin(x * 0.011 + seed * 2) * 9;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, baseY);
  ctx.closePath();
  ctx.fill();
  // Pine silhouettes along the crest.
  ctx.fillStyle = color;
  for (let i = 0; i < 46; i++) {
    const x = hash(seed * 100 + i) * W;
    const crest = baseY - height * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.0016 + seed)))
      - Math.sin(x * 0.011 + seed * 2) * 9;
    const hgt = 16 + hash(i + seed) * 22;
    ctx.beginPath();
    ctx.moveTo(x, crest - hgt);
    ctx.lineTo(x - hgt * 0.32, crest + 2);
    ctx.lineTo(x + hgt * 0.32, crest + 2);
    ctx.closePath();
    ctx.fill();
  }
  void t;
}

export function drawWater(ctx, phaseId, t) {
  const p = PALETTES[phaseId];
  ctx.fillStyle = grad(ctx, WATERLINE, H, [[0, p.waterTop], [0.35, p.waterLow], [1, shade(p.waterLow, -18)]]);
  ctx.fillRect(0, WATERLINE, W, H - WATERLINE);

  // Sun/moon glitter path.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 90; i++) {
    const row = hash(i * 17 + Math.floor(t * 2));
    const y = WATERLINE + 8 + row * 330;
    const spread = 26 + (y - WATERLINE) * 0.34;
    const x = p.sunX + (hash(i * 31) - 0.5) * 2 * spread
      + Math.sin(t * 1.7 + i * 2.4) * 7;
    const wdt = 8 + hash(i * 7) * (10 + (y - WATERLINE) * 0.09);
    ctx.globalAlpha = 0.10 + 0.22 * hash(i * 3);
    ctx.fillStyle = p.glitter;
    ctx.beginPath();
    ctx.ellipse(x, y, wdt, 1.6 + (y - WATERLINE) * 0.004, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Drifting surface lines give the water its slow movement.
  ctx.strokeStyle = 'rgba(255,255,255,.13)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const y = WATERLINE + 16 + i * 15 + Math.sin(t * 0.7 + i) * 2;
    const len = 40 + hash(i * 41) * 130;
    const x = ((hash(i * 53) * 1400 + t * (6 + i % 5 * 2)) % 1500) - 110;
    ctx.globalAlpha = 0.35 + 0.4 * hash(i * 19);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 3, x + len, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Bright waterline where sky meets lake.
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.fillRect(0, WATERLINE - 1, W, 2);
}

// Foreground dressing that changes with the spot: reeds, pier posts, rocks,
// lily pads. Drawn after the water, before the angler.
export function drawSpotDressing(ctx, spotId, phaseId, t) {
  const dark = PALETTES[phaseId].dark;
  if (spotId === 'reeds' || spotId === 'cove') {
    reedBank(ctx, 330, H - 26, 60, t, dark, 3);
    reedBank(ctx, 1150, H - 14, 90, t, dark, 8);
    reedBank(ctx, 640, WATERLINE + 30, 26, t, dark, 21, 0.42);
  }
  if (spotId === 'pier') {
    pierPosts(ctx, dark);
  }
  if (spotId === 'channel') {
    rocks(ctx, dark);
    reedBank(ctx, 1180, H - 16, 60, t, dark, 14);
  }
  if (spotId === 'cove') {
    lilyPads(ctx, t, dark);
    // Fireflies over the cove after dark.
    if (phaseId === 'night' || phaseId === 'dusk') {
      for (let i = 0; i < 22; i++) {
        const x = 420 + hash(i * 61) * 800 + Math.sin(t * 0.6 + i * 2.1) * 26;
        const y = 330 + hash(i * 67) * 210 + Math.cos(t * 0.8 + i * 1.7) * 16;
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + i * 2.6));
        ctx.fillStyle = '#ffe98a';
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
}

function reedBank(ctx, cx, baseY, spread, t, dark, seed, scale = 1) {
  for (let i = 0; i < 34; i++) {
    const x = cx + (hash(seed * 90 + i) - 0.5) * 2 * spread;
    const hgt = (60 + hash(i * 3 + seed) * 95) * scale;
    const sway = Math.sin(t * 1.1 + i * 0.7) * 5;
    const g = Math.round(96 - dark * 55);
    ctx.strokeStyle = `rgb(${Math.round(g * 0.55)},${g},${Math.round(g * 0.6)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.4, baseY - hgt * 0.6, x + sway, baseY - hgt);
    ctx.stroke();
    if (hash(i + seed) > 0.62) { // cattail head
      ctx.fillStyle = `rgb(${Math.round(110 - dark * 50)},${Math.round(74 - dark * 34)},40)`;
      ctx.beginPath();
      ctx.ellipse(x + sway, baseY - hgt - 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function pierPosts(ctx, dark) {
  const wood = `rgb(${Math.round(105 - dark * 55)},${Math.round(76 - dark * 40)},${Math.round(50 - dark * 26)})`;
  for (const [x, y, hgt] of [[560, 470, 120], [760, 430, 96], [980, 396, 74], [1150, 368, 56]]) {
    ctx.fillStyle = wood;
    ctx.fillRect(x - 9, y - hgt, 18, hgt + 26);
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.fillRect(x + 3, y - hgt, 6, hgt + 26);
    ctx.strokeStyle = 'rgba(255,255,255,.28)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + 24, 30, 6, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function rocks(ctx, dark) {
  for (const [x, y, r] of [[520, 640, 58], [1090, 600, 74], [880, 668, 44]]) {
    const base = Math.round(96 - dark * 48);
    ctx.fillStyle = `rgb(${base},${base + 6},${base + 14})`;
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.quadraticCurveTo(x - r * 0.7, y - r * 0.75, x - r * 0.1, y - r * 0.8);
    ctx.quadraticCurveTo(x + r * 0.7, y - r * 0.7, x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.25, y - r * 0.55, r * 0.4, r * 0.16, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.3)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y + 4, r * 1.15, 8, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function lilyPads(ctx, t, dark) {
  for (let i = 0; i < 12; i++) {
    const x = 470 + hash(i * 71) * 720;
    const y = 420 + hash(i * 73) * 230 + Math.sin(t * 0.8 + i) * 2;
    const r = 16 + hash(i * 79) * 22;
    const g = Math.round(88 - dark * 44);
    ctx.fillStyle = `rgb(${Math.round(g * 0.5)},${g},${Math.round(g * 0.62)})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, r, 0.5, Math.PI * 2 - 0.5);
    ctx.closePath();
    ctx.fill();
    if (hash(i * 83) > 0.6) {
      ctx.fillStyle = '#f6c9dd';
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * 6, y - 3 + Math.sin(a) * 4, 6, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd97a';
      ctx.beginPath(); ctx.arc(x, y - 3, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// Expanding rings where things touch the surface.
export class Ripples {
  constructor() { this.rings = []; }
  add(x, y, strength = 1, color = '255,255,255') {
    this.rings.push({ x, y, r: 4, max: 34 * strength + 14, a: 0.75, color });
    if (strength > 1.2) this.rings.push({ x, y, r: 2, max: 20 * strength, a: 0.6, color });
  }
  update(dt) {
    for (const r of this.rings) { r.r += dt * 46; r.a -= dt * 0.75; }
    this.rings = this.rings.filter((r) => r.a > 0 && r.r < r.max + 30);
  }
  draw(ctx) {
    ctx.lineWidth = 2.2;
    for (const r of this.rings) {
      ctx.strokeStyle = `rgba(${r.color},${Math.max(0, r.a)})`;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.30, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// Droplets for splashes, leaps and landed fish.
export class Splash {
  constructor() { this.drops = []; }
  burst(x, y, n = 26, power = 1) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
      const v = (90 + Math.random() * 230) * power;
      this.drops.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        r: 1.6 + Math.random() * 3.2, life: 0.9,
      });
    }
  }
  update(dt) {
    for (const d of this.drops) {
      d.vy += 620 * dt;
      d.x += d.vx * dt; d.y += d.vy * dt;
      d.life -= dt;
    }
    this.drops = this.drops.filter((d) => d.life > 0);
  }
  draw(ctx) {
    ctx.fillStyle = 'rgba(235,248,255,.9)';
    for (const d of this.drops) {
      ctx.globalAlpha = Math.min(1, d.life * 1.6);
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}
