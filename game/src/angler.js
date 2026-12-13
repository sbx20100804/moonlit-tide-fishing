// angler.js — the bank, the little pier, the angler and the rod.
//
// The rod is the tension gauge you feel with your eyes: it bends deeper and
// the line straightens and reddens as the fight heats up, and sags in a lazy
// curve while the bobber waits. Rod tip position is returned so the game
// can draw the line to bobber or fish.

import { PALETTES, H } from './water.js';

export const ANGLER = { x: 238, y: 470 }; // feet on the pier

export function drawBank(ctx, phaseId) {
  const dark = PALETTES[phaseId].dark;
  const grass = `rgb(${Math.round(74 - dark * 40)},${Math.round(112 - dark * 58)},${Math.round(66 - dark * 34)})`;
  const earth = `rgb(${Math.round(96 - dark * 48)},${Math.round(72 - dark * 36)},${Math.round(48 - dark * 22)})`;
  // Grassy bank sweeping in from the left.
  ctx.fillStyle = grass;
  ctx.beginPath();
  ctx.moveTo(0, 330);
  ctx.quadraticCurveTo(150, 352, 268, 428);
  ctx.quadraticCurveTo(352, 486, 372, 560);
  ctx.quadraticCurveTo(360, 650, 300, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = earth;
  ctx.beginPath();
  ctx.moveTo(268, 428);
  ctx.quadraticCurveTo(352, 486, 372, 560);
  ctx.quadraticCurveTo(360, 650, 300, H);
  ctx.lineTo(238, H);
  ctx.quadraticCurveTo(310, 580, 252, 470);
  ctx.quadraticCurveTo(232, 442, 268, 428);
  ctx.closePath();
  ctx.fill();

  // A round-topped tree with a lantern hanging over the pier.
  const trunk = `rgb(${Math.round(92 - dark * 44)},${Math.round(64 - dark * 30)},40)`;
  ctx.strokeStyle = trunk;
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(96, 452);
  ctx.quadraticCurveTo(104, 356, 138, 292);
  ctx.stroke();
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(128, 322);
  ctx.quadraticCurveTo(196, 292, 252, 300);
  ctx.stroke();
  const leaf = `rgb(${Math.round(58 - dark * 30)},${Math.round(104 - dark * 52)},${Math.round(60 - dark * 30)})`;
  ctx.fillStyle = leaf;
  for (const [x, y, r] of [[96, 262, 74], [162, 238, 62], [52, 300, 54], [196, 282, 46]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  // Lantern: warm point of light, brighter as the day darkens.
  const lx = 252, ly = 330;
  ctx.strokeStyle = 'rgba(30,24,18,.9)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(252, 300); ctx.lineTo(lx, ly - 14); ctx.stroke();
  if (dark > 0.1) {
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 120);
    g.addColorStop(0, `rgba(255,196,96,${0.5 * dark + 0.15})`);
    g.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 120, ly - 120, 240, 240);
  }
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(lx - 11, ly - 15, 22, 30);
  ctx.fillStyle = dark > 0.1 ? '#ffcf7a' : '#d9c9a0';
  ctx.fillRect(lx - 7, ly - 10, 14, 20);

  // Wooden pier planks out over the water.
  const wood = `rgb(${Math.round(128 - dark * 58)},${Math.round(94 - dark * 42)},${Math.round(58 - dark * 26)})`;
  const woodDark = `rgb(${Math.round(96 - dark * 44)},${Math.round(68 - dark * 30)},${Math.round(42 - dark * 18)})`;
  ctx.fillStyle = woodDark;
  ctx.fillRect(150, ANGLER.y + 8, 16, 92);
  ctx.fillRect(316, ANGLER.y + 8, 16, 108);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? wood : woodDark;
    ctx.fillRect(128 + i * 33, ANGLER.y, 31, 12);
  }
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  ctx.fillRect(128, ANGLER.y, 228, 3);
}

// Draws the angler holding the rod. bend 0..1 (fight tension), castLean for
// the throw animation, reelSpin for the handle. Returns the rod tip point.
export function drawAngler(ctx, { bend = 0, castLean = 0, reelSpin = 0, t = 0, phaseId = 'day' }) {
  const { x, y } = ANGLER;
  const dark = PALETTES[phaseId].dark;
  const coat = `rgb(${Math.round(196 - dark * 60)},${Math.round(84 - dark * 26)},${Math.round(58 - dark * 16)})`;
  const skin = `rgb(${Math.round(240 - dark * 60)},${Math.round(196 - dark * 46)},${Math.round(158 - dark * 36)})`;
  const hat = `rgb(${Math.round(238 - dark * 70)},${Math.round(206 - dark * 58)},${Math.round(128 - dark * 34)})`;
  const bob = Math.sin(t * 1.6) * 1.6;
  const hipY = y - 62 + bob;
  const lean = castLean * 0.5 - bend * 0.14;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean * 0.35);
  ctx.translate(-x, -y);

  // Legs and boots.
  ctx.strokeStyle = `rgb(${Math.round(62 - dark * 26)},${Math.round(70 - dark * 28)},${Math.round(92 - dark * 34)})`;
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 12, y - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, hipY); ctx.lineTo(x + 22, y - 4); ctx.stroke();
  ctx.fillStyle = '#3a2c20';
  ctx.fillRect(x - 24, y - 8, 26, 9);
  ctx.fillRect(x + 12, y - 8, 28, 9);

  // Coat body.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 20, hipY + 8);
  ctx.quadraticCurveTo(x - 24, hipY - 52, x - 6, hipY - 66);
  ctx.quadraticCurveTo(x + 18, hipY - 70, x + 24, hipY - 44);
  ctx.quadraticCurveTo(x + 28, hipY - 8, x + 20, hipY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.fillRect(x - 2, hipY - 62, 5, 70);

  // Head + wide straw hat.
  const headY = hipY - 84;
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(x + 4, headY, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(x + 4, headY - 10, 34, 8, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 2, headY - 17, 18, 11, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a8c';
  ctx.fillRect(x - 16, headY - 15, 38, 5);

  // Arms reaching to the rod grip.
  const grip = { x: x + 52, y: hipY - 34 };
  ctx.strokeStyle = coat;
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x + 14, hipY - 52); ctx.lineTo(grip.x - 8, grip.y + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 10, hipY - 40); ctx.lineTo(grip.x + 16, grip.y - 6); ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(grip.x - 6, grip.y + 3, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(grip.x + 18, grip.y - 7, 8, 0, Math.PI * 2); ctx.fill();

  // Rod: a tapered curve whose tip drops as bend grows.
  const rodLen = 300;
  const baseAng = -0.62 - castLean * 0.9 + bend * 0.30;
  const tip = {
    x: grip.x + Math.cos(baseAng) * rodLen * (1 - bend * 0.16),
    y: grip.y + Math.sin(baseAng) * rodLen + bend * 96,
  };
  const ctrl = {
    x: grip.x + Math.cos(baseAng - 0.12) * rodLen * 0.55,
    y: grip.y + Math.sin(baseAng - 0.12) * rodLen * 0.55 + bend * 26,
  };
  ctx.strokeStyle = `rgb(${Math.round(70 - dark * 24)},${Math.round(48 - dark * 16)},30)`;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(grip.x - 26, grip.y + 14);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(grip.x - 20, grip.y + 10);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y - 3, tip.x, tip.y);
  ctx.stroke();

  // Reel under the grip, handle spinning while the player cranks.
  ctx.fillStyle = '#2c3444';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 18, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9d2de';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 18, 8, 0, Math.PI * 2); ctx.fill();
  const hx = grip.x + 2 + Math.cos(reelSpin) * 17;
  const hy = grip.y + 18 + Math.sin(reelSpin) * 17;
  ctx.strokeStyle = '#2c3444';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(grip.x + 2, grip.y + 18); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.fillStyle = '#e8b13c';
  ctx.beginPath(); ctx.arc(hx, hy, 5.5, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
  return tip;
}

// The line from rod tip to its end. sag 0 = bar-taut, 1 = lazy curve;
// heat 0..1 tints it from pale to warning red.
export function drawLine(ctx, tip, end, { sag = 0.4, heat = 0 } = {}) {
  const midX = (tip.x + end.x) / 2;
  const midY = Math.max(tip.y, end.y) + sag * 90 - (1 - sag) * 14;
  const r = Math.round(240 + heat * 15);
  const g = Math.round(244 - heat * 170);
  const b = Math.round(230 - heat * 180);
  ctx.strokeStyle = `rgba(${r},${g},${b},.92)`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  ctx.stroke();
}

// Red-and-white bobber; dip 0..1 pushes it under.
export function drawBobber(ctx, x, y, dip = 0, t = 0) {
  const bobY = y + Math.sin(t * 2.2) * 2.4 + dip * 13;
  ctx.save();
  ctx.translate(x, bobY);
  ctx.rotate(Math.sin(t * 1.8) * 0.14 + dip * 0.3);
  ctx.fillStyle = '#f6f2e8';
  ctx.beginPath(); ctx.arc(0, 2, 11, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#d93a2e';
  ctx.beginPath(); ctx.arc(0, 2, 11, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c3444';
  ctx.fillRect(-2, -19, 4, 10);
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(0, -20, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return { x, y: bobY - 20 };
}
