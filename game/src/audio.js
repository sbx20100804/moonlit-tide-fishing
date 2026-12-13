// audio.js — every sound is synthesised with WebAudio; no audio files.
//
// A soft water-and-wind bed runs under the day, and short cues mark the
// moments that matter: the cast whoosh, the plop, nibble ticks, the bite
// alarm, reel clicks under tension, the splash of a landed fish and the
// coin tally. Audio starts on the first click/keypress (browser rule) and
// M mutes everything.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientGain = null;
    this.reelTimer = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    this.startAmbient();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.9;
    return this.muted;
  }

  // Filtered noise, slowly breathing = lake water against the pier posts.
  startAmbient() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brown-ish
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.022;
    lfo.connect(lfoGain); lfoGain.connect(this.ambientGain.gain);
    src.connect(filter); filter.connect(this.ambientGain);
    this.ambientGain.connect(this.master);
    src.start(); lfo.start();
  }

  tone(freq, dur, { type = 'sine', vol = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  noise(dur, { vol = 0.2, freq = 1200, q = 0.8, delay = 0, type = 'bandpass' } = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start(t0);
  }

  cast()  { this.noise(0.35, { vol: 0.12, freq: 900, q: 2 }); }
  plop()  { this.tone(320, 0.16, { vol: 0.22, slideTo: 90 }); this.noise(0.12, { vol: 0.08, freq: 700 }); }
  nibble(){ this.tone(880, 0.07, { type: 'triangle', vol: 0.10 }); }
  bite()  {
    this.tone(1180, 0.12, { type: 'square', vol: 0.10 });
    this.tone(1560, 0.16, { type: 'square', vol: 0.10, delay: 0.09 });
    this.noise(0.3, { vol: 0.18, freq: 1600 });
  }
  strike(){ this.noise(0.18, { vol: 0.16, freq: 2200, q: 1.5 }); }
  splash(big = false) {
    this.noise(big ? 0.7 : 0.4, { vol: big ? 0.3 : 0.18, freq: 1100 });
    this.tone(180, 0.3, { vol: 0.12, slideTo: 60 });
  }
  reelClick(tension) {
    // Called every frame while reeling; self-throttles, pitch climbs with strain.
    const now = performance.now();
    if (now - this.reelTimer < 90 - Math.min(50, tension * 0.4)) return;
    this.reelTimer = now;
    this.tone(1400 + tension * 9, 0.03, { type: 'square', vol: 0.045 });
  }
  creak() { this.tone(140, 0.22, { type: 'sawtooth', vol: 0.05, slideTo: 210 }); }
  snap()  {
    this.noise(0.08, { vol: 0.3, freq: 3200, q: 4 });
    this.tone(900, 0.3, { vol: 0.14, slideTo: 120 });
  }
  escape(){ this.tone(520, 0.35, { type: 'triangle', vol: 0.14, slideTo: 240 }); }
  coins(n = 5) {
    for (let i = 0; i < n; i++) {
      this.tone(1320 + i * 160, 0.14, { type: 'triangle', vol: 0.13, delay: i * 0.07 });
    }
  }
  buy()   { this.coins(4); this.tone(660, 0.2, { type: 'triangle', vol: 0.12, delay: 0.05 }); }
  denied(){ this.tone(220, 0.18, { type: 'square', vol: 0.08, slideTo: 180 }); }
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) =>
      this.tone(f, 0.42, { type: 'triangle', vol: 0.16, delay: i * 0.13 }));
  }
  ui()    { this.tone(740, 0.06, { type: 'triangle', vol: 0.08 }); }
}
