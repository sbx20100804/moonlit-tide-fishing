// fishart.js — painting each species so it looks like itself.
//
// One parametric fish: body length/depth, tail size, colours and a pattern
// (bars, spots, scales, patches, plates, glow...) all come from species.js.
// The same painter draws the faint underwater shadow while you wait, the
// leaping fish mid-fight, the flopping catch on the pier and the little
// portraits in the logbook, so a fish is recognisable everywhere it appears.

export function drawFish(ctx, species, x, y, size, opts = {}) {
  const {
    dir = 1,          // 1 faces right, -1 faces left
    alpha = 1,
    silhouette = false, // underwater shadow: one dark colour, no detail
    flop = 0,         // radians of body bend while flopping/leaping
    glow = null,      // force glow on/off; default from pattern
  } = opts;
  const L = species.look;
  const len = size * L.len;
  const dep = size * L.depth;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(flop);
  ctx.globalAlpha = alpha;

  const body = silhouette ? '#0d2138' : L.body;
  const belly = silhouette ? '#0d2138' : L.belly;
  const fin = silhouette ? '#0d2138' : L.fin;
  const accent = silhouette ? '#0d2138' : L.accent;

  if (!silhouette && (glow ?? L.pattern === 'glow')) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    g.addColorStop(0, hexA(L.accent, 0.4));
    g.addColorStop(1, hexA(L.accent, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.85, 0, Math.PI * 2); ctx.fill();
  }

  // Tail fin (forked), wagging via the flop bend.
  const wag = Math.sin(flop * 6) * dep * 0.16;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * (0.42 + L.tail * 0.55), -dep * 0.62 + wag,
    -len * (0.42 + L.tail), -dep * 0.78 + wag);
  ctx.quadraticCurveTo(-len * (0.42 + L.tail * 0.5), 0,
    -len * (0.42 + L.tail), dep * 0.78 + wag);
  ctx.quadraticCurveTo(-len * (0.42 + L.tail * 0.55), dep * 0.62 + wag,
    -len * 0.42, 0);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -dep * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -dep * 0.95, len * 0.22, -dep * 0.40);
  ctx.quadraticCurveTo(0, -dep * 0.28, -len * 0.18, -dep * 0.42);
  ctx.closePath();
  ctx.fill();

  // Body: a tapered almond, blunt at the head.
  const bodyPath = new Path2D();
  bodyPath.moveTo(len * 0.52, 0);
  bodyPath.bezierCurveTo(len * 0.34, -dep * 0.58, -len * 0.05, -dep * 0.55,
    -len * 0.46, -dep * 0.10);
  bodyPath.quadraticCurveTo(-len * 0.52, 0, -len * 0.46, dep * 0.10);
  bodyPath.bezierCurveTo(-len * 0.05, dep * 0.55, len * 0.34, dep * 0.58,
    len * 0.52, 0);
  bodyPath.closePath();
  ctx.fillStyle = body;
  ctx.fill(bodyPath);

  if (!silhouette) {
    ctx.save();
    ctx.clip(bodyPath);
    // Pale belly.
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(len * 0.02, dep * 0.52, len * 0.52, dep * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    paintPattern(ctx, species, len, dep, accent);
    // Wet sheen along the back.
    ctx.fillStyle = 'rgba(255,255,255,.28)';
    ctx.beginPath();
    ctx.ellipse(len * 0.05, -dep * 0.34, len * 0.36, dep * 0.13, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pectoral fin.
  ctx.fillStyle = fin;
  ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, dep * 0.16);
  ctx.quadraticCurveTo(len * 0.02, dep * 0.52, -len * 0.10, dep * 0.44);
  ctx.quadraticCurveTo(len * 0.02, dep * 0.20, len * 0.16, dep * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = alpha;

  if (!silhouette) {
    // Gill curve, eye, mouth. Catfish get their whiskers, pike a long jaw.
    ctx.strokeStyle = hexA(accent, 0.55);
    ctx.lineWidth = Math.max(1.4, size * 0.016);
    ctx.beginPath();
    ctx.arc(len * 0.30, 0, dep * 0.42, -1.15, 1.15);
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(len * 0.38, -dep * 0.16, size * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14202e';
    ctx.beginPath(); ctx.arc(len * 0.395, -dep * 0.16, size * 0.026, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = 'rgba(20,32,46,.65)';
    ctx.lineWidth = Math.max(1.4, size * 0.018);
    ctx.beginPath();
    if (species.id === 'pike') {
      ctx.moveTo(len * 0.52, dep * 0.04);
      ctx.lineTo(len * 0.30, dep * 0.10);
    } else {
      ctx.arc(len * 0.47, dep * 0.10, size * 0.05, 0.4, 2.2);
    }
    ctx.stroke();

    if (species.id === 'catfish') {
      ctx.strokeStyle = hexA(accent, 0.8);
      ctx.lineWidth = Math.max(1.6, size * 0.02);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.50, dep * 0.06);
        ctx.quadraticCurveTo(len * 0.66, dep * (0.06 + s * 0.22),
          len * 0.60, dep * (0.06 + s * 0.5));
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function paintPattern(ctx, species, len, dep, accent) {
  const kind = species.look.pattern;
  ctx.fillStyle = hexA(accent, 0.75);
  ctx.strokeStyle = hexA(accent, 0.55);
  if (kind === 'bars') {
    for (let i = 0; i < 5; i++) {
      const x = len * (0.28 - i * 0.16);
      ctx.beginPath();
      ctx.ellipse(x, -dep * 0.08, len * 0.035, dep * 0.46, 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'stripe') {
    ctx.beginPath();
    ctx.ellipse(0, -dep * 0.05, len * 0.5, dep * 0.10, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'spots') {
    for (let i = 0; i < 26; i++) {
      const fx = ((i * 37) % 90) / 90 - 0.42;
      const fy = (((i * 53) % 70) / 70 - 0.5) * 0.8;
      ctx.beginPath();
      ctx.arc(len * fx, dep * fy, len * 0.022 + (i % 3) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'scales') {
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 8; i++) {
        const x = len * (0.34 - i * 0.11) + (row % 2) * len * 0.05;
        const y = dep * (-0.30 + row * 0.2);
        ctx.beginPath();
        ctx.arc(x, y, len * 0.055, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
    }
  } else if (kind === 'patches') {
    for (const [fx, fy, r] of [[0.30, -0.18, 0.13], [0.02, 0.05, 0.17],
                               [-0.28, -0.12, 0.12], [0.42, 0.14, 0.08]]) {
      ctx.beginPath();
      ctx.ellipse(len * fx, dep * fy, len * r, dep * r * 1.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'plates') {
    for (let i = 0; i < 7; i++) {
      const x = len * (0.34 - i * 0.13);
      ctx.beginPath();
      ctx.moveTo(x, -dep * 0.34);
      ctx.lineTo(x + len * 0.05, -dep * 0.10);
      ctx.lineTo(x - len * 0.05, -dep * 0.10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(-len * 0.46, -dep * 0.045, len * 0.92, dep * 0.09);
  } else if (kind === 'glow') {
    ctx.fillStyle = hexA(accent, 0.9);
    for (let i = 0; i < 8; i++) {
      const x = len * (0.38 - i * 0.115);
      ctx.beginPath();
      ctx.arc(x, -dep * 0.06 + Math.sin(i * 1.3) * dep * 0.06, len * 0.026, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// #rrggbb + alpha -> rgba() string.
export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 0xff},${n & 0xff},${a})`;
}
