/**
 * Procedural Web Audio devotional soundscape for the Lord Hanumanji pre-game blessing intro.
 * Synthesizes a warm tanpura drone bed, multi-partial bronze temple bell, resonant shankh (conch),
 * serene bansuri flute pentatonic phrases, and delicate glow chimes with zero external audio files.
 */
export class HanumanAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.droneGain = null;
    this._droneNodes = [];
    this._activeTimers = [];
    this._muted = false;
    this._disposed = false;
    this._unlocked = false;
  }

  /** Attempt to initialize or resume the Web Audio context. Safe to call repeatedly. */
  unlock() {
    if (this._disposed) return false;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this._muted ? 0 : 0.78;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        const p = this.ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (!this._disposed && this.ctx?.state === 'running') {
              this._unlocked = true;
              this._ensureDrone();
            }
          }).catch(() => {});
        }
      }
      if (this.ctx.state === 'running') {
        this._unlocked = true;
        this._ensureDrone();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  isUnlocked() {
    return this._unlocked && this.ctx?.state === 'running';
  }

  setMuted(muted) {
    this._muted = !!muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this._muted ? 0.0 : 0.78, now, 0.08);
    }
  }

  isMuted() {
    return this._muted;
  }

  _ready() {
    return !this._disposed && this.ctx && this.masterGain && this.ctx.state === 'running';
  }

  /** Warm subtle sacred tanpura drone in D (Sa-Pa-Sa). */
  _ensureDrone() {
    if (this._droneNodes.length > 0 || !this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 460;
    lp.Q.value = 0.8;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.055, now + 2.4);

    lp.connect(g).connect(this.masterGain);
    this.droneGain = g;

    // Gentle Sa (D3), Pa (A3), Sa (D2) with slight organic detune
    const voices = [
      { freq: 146.83, type: 'triangle', gain: 0.42 },
      { freq: 147.22, type: 'sine', gain: 0.36 },
      { freq: 220.0, type: 'sine', gain: 0.25 },
      { freq: 73.42, type: 'sine', gain: 0.38 },
    ];

    voices.forEach((v) => {
      const osc = ctx.createOscillator();
      const vg = ctx.createGain();
      osc.type = v.type;
      osc.frequency.value = v.freq;
      vg.gain.value = v.gain;
      osc.connect(vg).connect(lp);
      osc.start(now);
      this._droneNodes.push(osc);
    });
  }

  /** Rich bronze Indian temple bell (ghanta) with authentic shimmering partials. */
  playTempleBell(strength = 1.0) {
    if (!this._ready() || this._muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const base = 528; // warm sacred C#5/D-ish bell fundamental
    const partials = [
      { ratio: 1.0, amp: 0.16, dur: 4.8 },
      { ratio: 2.0, amp: 0.085, dur: 3.6 },
      { ratio: 2.756, amp: 0.06, dur: 2.9 },
      { ratio: 3.01, amp: 0.04, dur: 2.4 },
      { ratio: 4.07, amp: 0.025, dur: 1.8 },
      { ratio: 5.4, amp: 0.015, dur: 1.2 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * p.ratio, now);
      osc.frequency.exponentialRampToValueAtTime(base * p.ratio * 0.997, now + p.dur);

      const peak = p.amp * strength;
      g.gain.setValueAtTime(0.0002, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0002, now + p.dur);

      osc.connect(g).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + p.dur + 0.08);
    });

    // Subtle soft metallic striker kiss
    const strikeLen = Math.floor(ctx.sampleRate * 0.035);
    const buf = ctx.createBuffer(1, strikeLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < strikeLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (strikeLen * 0.22));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 2.5;
    const ng = ctx.createGain();
    ng.gain.value = 0.045 * strength;
    noise.connect(bp).connect(ng).connect(this.masterGain);
    noise.start(now);
  }

  /** Warm resonant shankh (conch shell) swell with breathy formant body. */
  playShankh(duration = 3.2) {
    if (!this._ready() || this._muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const bp = ctx.createBiquadFilter();
    const lp = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    const root = 293.66; // D4
    osc1.frequency.setValueAtTime(root * 0.96, now);
    osc1.frequency.exponentialRampToValueAtTime(root, now + 0.65);
    osc1.frequency.setValueAtTime(root, now + duration - 0.8);
    osc1.frequency.exponentialRampToValueAtTime(root * 0.985, now + duration);

    osc2.frequency.setValueAtTime(root * 0.96 * 2.002, now);
    osc2.frequency.exponentialRampToValueAtTime(root * 2.002, now + 0.65);

    // Subtle organic vibrato
    lfo.frequency.value = 4.6;
    lfoGain.gain.value = 2.4;
    lfo.connect(lfoGain).connect(osc1.frequency);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(760, now + duration * 0.48);
    bp.frequency.exponentialRampToValueAtTime(510, now + duration);
    bp.Q.value = 2.1;

    lp.type = 'lowpass';
    lp.frequency.value = 1400;

    const g1 = ctx.createGain();
    g1.gain.value = 0.72;
    const g2 = ctx.createGain();
    g2.gain.value = 0.28;

    env.gain.setValueAtTime(0.0002, now);
    env.gain.linearRampToValueAtTime(0.088, now + 0.65);
    env.gain.setValueAtTime(0.082, now + duration * 0.68);
    env.gain.exponentialRampToValueAtTime(0.0002, now + duration);

    osc1.connect(g1).connect(bp);
    osc2.connect(g2).connect(bp);
    bp.connect(lp).connect(env).connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    const stopAt = now + duration + 0.08;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    lfo.stop(stopAt);
  }

  /** Serene bansuri bamboo flute pentatonic phrase (Raag Bhupali inspired). */
  playFlutePhrase(variant = 0) {
    if (!this._ready() || this._muted) return;
    const ctx = this.ctx;

    // D major pentatonic: D4, E4, F#4, A4, B4, D5
    const phrases = [
      // Gentle ascending greeting
      [
        { f: 587.33, t: 0.0, d: 0.72 },
        { f: 659.25, t: 0.68, d: 0.65 },
        { f: 739.99, t: 1.28, d: 0.95 },
        { f: 880.0, t: 2.15, d: 1.45 },
      ],
      // Peaceful descending blessing
      [
        { f: 880.0, t: 0.0, d: 0.85 },
        { f: 739.99, t: 0.8, d: 0.7 },
        { f: 659.25, t: 1.45, d: 0.75 },
        { f: 587.33, t: 2.15, d: 1.75 },
      ],
      // High joyful birthday shimmer motif
      [
        { f: 587.33, t: 0.0, d: 0.55 },
        { f: 739.99, t: 0.52, d: 0.55 },
        { f: 880.0, t: 1.04, d: 0.68 },
        { f: 1174.66, t: 1.66, d: 1.35 },
        { f: 987.77, t: 2.95, d: 1.15 },
      ],
    ];

    const notes = phrases[variant % phrases.length];
    const baseNow = ctx.currentTime;

    notes.forEach((n) => {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const vibG = ctx.createGain();
      const g = ctx.createGain();
      const hg = ctx.createGain();
      const lp = ctx.createBiquadFilter();

      const start = baseNow + n.t;
      const end = start + n.d;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f * 0.988, start);
      osc.frequency.exponentialRampToValueAtTime(n.f, start + 0.14);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(n.f * 2.0, start);
      hg.gain.value = 0.08;

      vib.frequency.value = 5.2;
      vibG.gain.value = n.f * 0.0045;
      vib.connect(vibG).connect(osc.frequency);

      lp.type = 'lowpass';
      lp.frequency.value = 2100;

      g.gain.setValueAtTime(0.0002, start);
      g.gain.linearRampToValueAtTime(0.068, start + 0.14);
      g.gain.setValueAtTime(0.056, end - Math.min(0.28, n.d * 0.4));
      g.gain.exponentialRampToValueAtTime(0.0002, end);

      osc.connect(lp);
      harmonic.connect(hg).connect(lp);
      lp.connect(g).connect(this.masterGain);

      osc.start(start);
      harmonic.start(start);
      vib.start(start);
      osc.stop(end + 0.05);
      harmonic.stop(end + 0.05);
      vib.stop(end + 0.05);
    });
  }

  /** Delicate crystalline shimmer chime synced to colour-scan wave & wish morphs. */
  playGlowChime(pitchScale = 1.0) {
    if (!this._ready() || this._muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const freqs = [587.33, 880.0, 1174.66, 1479.98].map((f) => f * pitchScale);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(f, t);

      g.gain.setValueAtTime(0.0002, t);
      g.gain.linearRampToValueAtTime(0.038 - idx * 0.005, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0002, t + 1.45);

      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 1.5);
    });
  }

  fadeOut(durationSec = 0.9) {
    if (!this.masterGain || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, Math.max(0.08, durationSec * 0.3));
    } catch {
      // ignore teardown races
    }
  }

  dispose() {
    this._disposed = true;
    this._activeTimers.forEach((id) => clearTimeout(id));
    this._activeTimers = [];
    this._droneNodes.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // ignore
      }
    });
    this._droneNodes = [];
    if (this.ctx) {
      try {
        this.ctx.close().catch(() => {});
      } catch {
        // ignore
      }
      this.ctx = null;
    }
    this.masterGain = null;
    this.droneGain = null;
  }
}
