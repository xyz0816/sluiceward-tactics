// 100% offline procedural Web Audio synthesizer for hydraulic locks, strikes, chains, and miss deflections.
class SoundEngine {
  constructor() { this.ctx = null; this.enabled = true; }
  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') { const C = window.AudioContext || window.webkitAudioContext; if (C) this.ctx = new C(); }
    if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }
  toggle() { this.enabled = !this.enabled; return this.enabled; }
  tone(f1, f2, dur, type = 'triangle', vol = 0.14, delay = 0) {
    const ctx = this.ensure(); if (!ctx) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur, freq, vol = 0.12, delay = 0) {
    const ctx = this.ensure(); if (!ctx) return;
    const t = ctx.currentTime + delay, n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < n; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; flt.type = 'bandpass'; flt.frequency.setValueAtTime(freq, t); flt.Q.setValueAtTime(1.4, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt); flt.connect(g); g.connect(ctx.destination); src.start(t); src.stop(t + dur + 0.02);
  }
  playStep() { this.tone(190, 120, 0.07, 'triangle', 0.08); }
  playSelect() { this.tone(440, 520, 0.06, 'sine', 0.07); }
  playHit() { this.tone(180, 62, 0.16, 'sawtooth', 0.14); this.noise(0.11, 900, 0.1); }
  playComboHit() { this.tone(240, 90, 0.18, 'sawtooth', 0.15); this.tone(520, 780, 0.2, 'triangle', 0.11, 0.04); this.tone(780, 1040, 0.22, 'sine', 0.09, 0.1); }
  playVoltChain() { this.tone(860, 320, 0.14, 'sawtooth', 0.1); this.tone(1120, 520, 0.18, 'square', 0.07, 0.05); this.noise(0.18, 2600, 0.08, 0.02); }
  playSluiceFlood() { this.tone(140, 95, 0.22, 'square', 0.1); this.noise(0.55, 540, 0.16, 0.06); this.noise(0.45, 920, 0.1, 0.14); }
  playSteamCloud() { this.noise(0.42, 1800, 0.11); }
  playMiss(code) { if (code === 'COVER') { this.tone(1180, 740, 0.18, 'triangle', 0.12); this.tone(1620, 980, 0.12, 'sine', 0.08, 0.02); } else { this.noise(0.22, 1400, 0.09); this.tone(360, 210, 0.16, 'sine', 0.06); } }
  playTurnChime(ally) { if (ally) { this.tone(392, 523, 0.15, 'triangle', 0.08); this.tone(523, 659, 0.18, 'sine', 0.07, 0.08); } else this.tone(262, 220, 0.18, 'sawtooth', 0.06); }
  playVictory() { [392, 493.88, 587.33, 783.99].forEach((n, i) => this.tone(n, n, 0.28, 'triangle', 0.11, i * 0.1)); }
}
export const sound = new SoundEngine();
