// ui.js — panels, meters, buttons and text: the interface that stays out of
// the water. Big type, dark translucent panels with pale ink, so the HUD
// reads at a glance even shrunk to a thumbnail.

export const INK = '#f4ecd8';
export const INK_DIM = '#c9c2ab';
export const GOLD = '#ffd97a';
export const PANEL = 'rgba(16,28,46,.88)';
export const PANEL_EDGE = 'rgba(244,236,216,.35)';

export function font(size, weight = 'bold') {
  return `${weight} ${size}px Georgia, 'Times New Roman', serif`;
}

export function text(ctx, str, x, y, { size = 20, color = INK, align = 'left',
                                       weight = 'bold', shadow = true } = {}) {
  ctx.font = font(size, weight);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (shadow) {
    ctx.fillStyle = 'rgba(5,10,20,.75)';
    ctx.fillText(str, x + 2, y + 2);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function panel(ctx, x, y, w, h, { fill = PANEL, radius = 14 } = {}) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A labelled meter: tension, stamina, cast power, goal progress.
export function meter(ctx, x, y, w, h, frac, { from = '#57c785', to = null,
                                                back = 'rgba(8,16,30,.8)',
                                                edge = PANEL_EDGE } = {}) {
  ctx.fillStyle = back;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 2) {
    if (to) {
      const g = ctx.createLinearGradient(x, y, x + w, y);
      g.addColorStop(0, from); g.addColorStop(1, to);
      ctx.fillStyle = g;
    } else ctx.fillStyle = from;
    roundRect(ctx, x + 2, y + 2, fw, h - 4, (h - 4) / 2);
    ctx.fill();
  }
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.stroke();
}

// Buttons are re-registered every frame by whoever draws them; the game
// asks hit() on click. Hover is tracked from the last mouse position.
export class Buttons {
  constructor() { this.list = []; this.mouse = { x: -99, y: -99 }; }
  begin(mouse) { this.list = []; this.mouse = mouse; }
  add(ctx, id, x, y, w, h, label, { size = 19, active = false, disabled = false,
                                   accent = GOLD } = {}) {
    const hover = !disabled && this.mouse.x >= x && this.mouse.x <= x + w
      && this.mouse.y >= y && this.mouse.y <= y + h;
    ctx.fillStyle = disabled ? 'rgba(40,50,66,.75)'
      : active ? 'rgba(122,90,28,.92)'
      : hover ? 'rgba(58,84,120,.95)' : 'rgba(28,44,68,.9)';
    ctx.strokeStyle = active ? accent : PANEL_EDGE;
    ctx.lineWidth = active ? 2.6 : 1.8;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill(); ctx.stroke();
    text(ctx, label, x + w / 2, y + h / 2 + 1, {
      size, align: 'center', color: disabled ? '#8b93a3' : INK,
    });
    this.list.push({ id, x, y, w, h, disabled });
    return hover;
  }
  hit(x, y) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i];
      if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
    }
    return null;
  }
}

// A coin: gold disc with a darker rim and a shine. Drawn, never an emoji.
export function coin(ctx, x, y, r = 11) {
  ctx.fillStyle = '#e8a91c';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.34, r * 0.24, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#9a6b0e';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.stroke();
}

// Word-wrap for blurbs and help text.
export function wrapText(ctx, str, x, y, maxW, { size = 18, color = INK_DIM,
                                                 lineH = 24, align = 'left',
                                                 weight = 'normal' } = {}) {
  ctx.font = font(size, weight);
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxW && line) {
      text(ctx, line, x, cy, { size, color, align, weight });
      line = word; cy += lineH;
    } else line = trial;
  }
  if (line) { text(ctx, line, x, cy, { size, color, align, weight }); cy += lineH; }
  return cy;
}
