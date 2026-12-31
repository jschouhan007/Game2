import { SoundEngine } from '../audio/SoundEngine.js';

/**
 * Wraps existing procedural SoundEngine with crisp daylight ambience
 * and tactile SFX (wax seal break, reception bell, keypad beeps, red-string snap, camera shutter).
 */
export class MysteryAudio {
  constructor() {
    this.base = new SoundEngine();
    this._breezeGain = null;
    this._breezeFilter = null;
    this._started = false;
    this._curZone = 'street';
    this._muted = false;
    this._vols = { master: 0.85, music: 0.55, ambience: 0.6, sfx: 0.8 };
    this._rooftopTimer = null;
    this._birdTimer = null;
    this._carouselTimer = null;
    this._carouselStep = 0;
  }

  unlock() {
    this.base.unlock();
    this._applyVolumes();
    if (!this._started && this.base.ctx) {
      this._startAmbienceBeds();
    }
  }

  setMuted(muted) {
    this._muted = !!muted;
    this.base.setMuted(this._muted);
    this._applyVolumes();
  }

  setVolumes({ master, music, ambience, sfx } = {}) {
    if (typeof master === 'number') this._vols.master = master;
    if (typeof music === 'number') this._vols.music = music;
    if (typeof ambience === 'number') this._vols.ambience = ambience;
    if (typeof sfx === 'number') this._vols.sfx = sfx;
    this._applyVolumes();
  }

  _applyVolumes() {
    const m = this._muted ? 0 : this._vols.master;
    this.base.setVolumes({
      musicVol: this._vols.music * m,
      ambienceVol: this._vols.ambience * m,
      sfxVol: this._vols.sfx * m,
    });
    if (this._breezeGain && this.base.ctx) {
      this.setZone(this._curZone);
    }
  }

  _startAmbienceBeds() {
    const ctx = this.base.ctx;
    if (!ctx) return;
    this._started = true;

    const buf = this.base._pinkNoiseBuffer ? this.base._pinkNoiseBuffer(3.0) : null;
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;
      const gain = ctx.createGain();
      gain.gain.value = 0.0;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
      this._breezeFilter = filter;
      this._breezeGain = gain;
    }

    // Gentle occasional morning birdsong chirp when outdoors in town sectors
    this._birdTimer = window.setInterval(() => {
      if (this._muted || !this.base.ctx) return;
      const outdoor = ['street', 'bakery_alley', 'garden', 'courtyard', 'rooftop', 'artisan_quarter', 'canal_district', 'vineyard_park', 'grand_square'].includes(this._curZone);
      if (!outdoor) return;
      const chance = this._curZone === 'vineyard_park' ? 0.68 : this._curZone === 'canal_district' ? 0.52 : 0.4;
      if (Math.random() > chance) return;
      this._playBirdChirp();
    }, 3600);

    this.setZone(this._curZone);
  }

  _playBirdChirp() {
    const ctx = this.base.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const v = 0.018 * this._vols.master * this._vols.ambience;
    const f0 = 2100 + Math.random() * 700;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.32, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.94, now + 0.2);
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(v, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.22);
    osc.connect(g).connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.24);
  }

  setZone(zoneId) {
    this._curZone = zoneId;
    const ctx = this.base.ctx;
    if (!ctx || !this._breezeGain) return;
    const now = ctx.currentTime;
    const m = this._muted ? 0 : this._vols.master * this._vols.ambience;
    const outdoor = ['street', 'bakery_alley', 'garden', 'courtyard', 'rooftop', 'artisan_quarter', 'canal_district', 'vineyard_park', 'grand_square'].includes(zoneId);
    const target =
      zoneId === 'canal_district' ? 0.04 :
      zoneId === 'artisan_quarter' ? 0.036 :
      outdoor ? 0.026 : 0.008;
    const freq =
      zoneId === 'canal_district' ? 1150 :
      zoneId === 'artisan_quarter' ? 620 :
      outdoor ? 820 : 340;
    this._breezeGain.gain.setTargetAtTime(target * m, now, 0.35);
    this._breezeFilter.frequency.setTargetAtTime(freq, now, 0.35);

    if (zoneId === 'grand_square') this.startCarouselMusic();
    else this.stopCarouselMusic();
  }

  startCarouselMusic() {
    if (this._carouselTimer || this._muted) return;
    // Light, cheerful music-box waltz notes for Festival Carousel Square
    const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 739.99, 880.0, 739.99, 523.25, 659.25, 1046.5, 783.99];
    this._carouselTimer = window.setInterval(() => {
      const ctx = this.base.ctx;
      if (!ctx || this._muted || this._curZone !== 'grand_square') return;
      const now = ctx.currentTime;
      const f = notes[this._carouselStep % notes.length];
      this._carouselStep++;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      const v = 0.022 * this._vols.master * this._vols.music;
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(v, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.56);
      osc.connect(g).connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.6);
    }, 520);
  }

  stopCarouselMusic() {
    if (this._carouselTimer) {
      clearInterval(this._carouselTimer);
      this._carouselTimer = null;
    }
  }

  startRooftopMusic() {
    if (this._rooftopTimer || this._muted) return;
    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
    ];
    let step = 0;
    const playChord = () => {
      const ctx = this.base.ctx;
      if (!ctx || this._muted) return;
      const now = ctx.currentTime;
      const v = 0.028 * this._vols.master * this._vols.music;
      const notes = chords[step % chords.length];
      step++;
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        g.gain.setValueAtTime(0.0005, now + i * 0.06);
        g.gain.linearRampToValueAtTime(v, now + i * 0.06 + 0.3);
        g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.06 + 2.6);
        osc.connect(g).connect(ctx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 2.7);
      });
    };
    playChord();
    this._rooftopTimer = window.setInterval(playChord, 3000);
  }

  stopRooftopMusic() {
    if (this._rooftopTimer) {
      clearInterval(this._rooftopTimer);
      this._rooftopTimer = null;
    }
  }

  playFootstep(surface = 'stone') {
    const mapped =
      surface === 'marble' ? 'marble' :
      surface === 'wood' || surface === 'wood_deck' ? 'sand' :
      'stone';
    this.base.playFootstep(mapped);
  }

  playClueFound() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.08 * this._vols.master * this._vols.sfx;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      g.gain.setValueAtTime(0.0005, now + i * 0.08);
      g.gain.linearRampToValueAtTime(v, now + i * 0.08 + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.08 + 0.46);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.5);
    });
  }

  playWaxBreak() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const buf = this.base._pinkNoiseBuffer ? this.base._pinkNoiseBuffer(0.35) : null;
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.09 * this._vols.master * this._vols.sfx, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.22);
      src.connect(flt).connect(g).connect(ctx.destination);
      src.start(now); src.stop(now + 0.25);
    }
    this.playClueFound();
  }

  playDeskBell() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.09 * this._vols.master * this._vols.sfx;
    [1318.5, 2637, 3955].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(v / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 1.15 - i * 0.25);
      osc.connect(g).connect(ctx.destination);
      osc.start(now); osc.stop(now + 1.2);
    });
  }

  playKeypadBeep(ok = true) {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = ok ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(ok ? 980 : 195, now);
    g.gain.setValueAtTime(0.06 * this._vols.master * this._vols.sfx, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + (ok ? 0.14 : 0.24));
    osc.connect(g).connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.26);
  }

  playStringLink() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.08 * this._vols.master * this._vols.sfx;
    [392.0, 587.33, 783.99].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.055);
      g.gain.setValueAtTime(v, now + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.055 + 0.48);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.055); osc.stop(now + i * 0.055 + 0.52);
    });
  }

  playShutter() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const buf = this.base._pinkNoiseBuffer ? this.base._pinkNoiseBuffer(0.2) : null;
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11 * this._vols.master * this._vols.sfx, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.08);
      src.connect(g).connect(ctx.destination);
      src.start(now); src.stop(now + 0.1);
    }
    this.playKeypadBeep(true);
  }

  playKeyPickup() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.09 * this._vols.master * this._vols.sfx;
    [880, 1174.66, 1567.98].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      g.gain.setValueAtTime(0.0005, now + i * 0.06);
      g.gain.linearRampToValueAtTime(v, now + i * 0.06 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.06 + 0.42);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.45);
    });
  }

  playDoorOpen() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.22);
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(0.05 * this._vols.master * this._vols.sfx, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.26);
    osc.connect(g).connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.28);
  }

  playPianoChord(idx = 0) {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const chords = [
      [261.63, 329.63, 392.0, 523.25],
      [293.66, 369.99, 440.0, 587.33],
      [329.63, 392.0, 493.88, 659.25],
      [349.23, 440.0, 523.25, 698.46],
    ];
    const chord = chords[idx % chords.length];
    const now = ctx.currentTime;
    const v = 0.065 * this._vols.master * this._vols.sfx;
    chord.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.065);
      g.gain.setValueAtTime(0.0005, now + i * 0.065);
      g.gain.linearRampToValueAtTime(v, now + i * 0.065 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.065 + 1.35);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.065); osc.stop(now + i * 0.065 + 1.4);
    });
  }

  playStampChime() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.08 * this._vols.master * this._vols.sfx;
    [659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.075);
      g.gain.setValueAtTime(0.0005, now + i * 0.075);
      g.gain.linearRampToValueAtTime(v, now + i * 0.075 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.075 + 0.52);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.075); osc.stop(now + i * 0.075 + 0.55);
    });
  }

  startEngine(kind = 'supercar') {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    this.stopEngine();
    const isCar = kind === 'supercar';
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc1.type = isCar ? 'sawtooth' : 'square';
    osc2.type = isCar ? 'triangle' : 'sawtooth';
    osc1.frequency.value = isCar ? 58 : 74;
    osc2.frequency.value = isCar ? 116 : 37;
    filter.type = 'lowpass';
    filter.frequency.value = isCar ? 240 : 320;
    filter.Q.value = isCar ? 2.4 : 1.6;
    gain.gain.value = 0.0005;
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain).connect(ctx.destination);
    osc1.start();
    osc2.start();
    this._engine = { osc1, osc2, filter, gain, kind };
    this.playIgnition(kind);
  }

  playIgnition(kind = 'supercar') {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const isCar = kind === 'supercar';
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = isCar ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isCar ? 62 : 95, now);
    osc.frequency.exponentialRampToValueAtTime(isCar ? 168 : 145, now + (isCar ? 0.24 : 0.16));
    osc.frequency.exponentialRampToValueAtTime(isCar ? 66 : 78, now + (isCar ? 0.52 : 0.32));
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(isCar ? 520 : 420, now);
    const v = (isCar ? 0.075 : 0.045) * this._vols.master * this._vols.sfx;
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(v, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0005, now + (isCar ? 0.58 : 0.35));
    osc.connect(flt).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  updateEngine(speedRatio = 0, throttle = false) {
    if (!this._engine || !this.base.ctx) return;
    const ctx = this.base.ctx;
    const now = ctx.currentTime;
    const m = this._muted ? 0 : this._vols.master * this._vols.sfx;
    const r = Math.min(1, Math.max(0, Math.abs(speedRatio)));
    const isCar = this._engine.kind === 'supercar';
    const baseF = isCar ? 54 + r * 155 + (throttle ? 18 : 0) : 68 + r * 110 + (throttle ? 12 : 0);
    this._engine.osc1.frequency.setTargetAtTime(baseF, now, 0.06);
    this._engine.osc2.frequency.setTargetAtTime(isCar ? baseF * 1.98 : baseF * 0.5, now, 0.06);
    this._engine.filter.frequency.setTargetAtTime(isCar ? 220 + r * 720 + (throttle ? 180 : 0) : 280 + r * 420, now, 0.07);
    const targetGain = (isCar ? 0.022 + r * 0.042 + (throttle ? 0.012 : 0) : 0.016 + r * 0.028) * m;
    this._engine.gain.gain.setTargetAtTime(targetGain, now, 0.08);
  }

  stopEngine() {
    if (!this._engine) return;
    try {
      this._engine.osc1.stop();
      this._engine.osc2.stop();
    } catch {
      // ignore already stopped
    }
    this._engine = null;
  }

  playHorn(kind = 'supercar') {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const isCar = kind === 'supercar';
    const freqs = isCar ? [415.3, 523.25] : [698.46];
    const v = (isCar ? 0.065 : 0.055) * this._vols.master * this._vols.sfx;
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = isCar ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f, now);
      flt.type = 'lowpass';
      flt.frequency.value = isCar ? 1400 : 1800;
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(v, now + 0.02);
      g.gain.setValueAtTime(v * 0.9, now + (isCar ? 0.28 : 0.14));
      g.gain.exponentialRampToValueAtTime(0.0005, now + (isCar ? 0.36 : 0.2));
      osc.connect(flt).connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    });
  }

  playBoost() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.35);
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(650, now);
    flt.frequency.exponentialRampToValueAtTime(2200, now + 0.38);
    const v = 0.08 * this._vols.master * this._vols.sfx;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(v, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.48);
    osc.connect(flt).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  playStarCollect() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const notes = [587.33, 880, 1174.66];
    const v = 0.075 * this._vols.master * this._vols.sfx;
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.065);
      g.gain.setValueAtTime(0.0008, now + idx * 0.065);
      g.gain.linearRampToValueAtTime(v, now + idx * 0.065 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, now + idx * 0.065 + 0.32);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.35);
    });
  }

  playLapFanfare() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const v = 0.085 * this._vols.master * this._vols.sfx;
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.09);
      g.gain.setValueAtTime(0.0008, now + idx * 0.09);
      g.gain.linearRampToValueAtTime(v, now + idx * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0005, now + idx * 0.09 + 0.55);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.6);
    });
  }

  playCountdownBeep(go = false) {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = go ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(go ? 880 : 440, now);
    const v = (go ? 0.11 : 0.055) * this._vols.master * this._vols.sfx;
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(v, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, now + (go ? 0.42 : 0.16));
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (go ? 0.45 : 0.18));
  }

  playCrowdCheer() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const dur = 1.1;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.7;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(950, ctx.currentTime);
    bp.Q.value = 0.85;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    const peak = 0.075 * this._vols.master * this._vols.ambience;
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.22);
    g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.05);
  }

  playResetChime() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.14);
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(0.06 * this._vols.master * this._vols.sfx, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.2);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playGunshot(kind = 'revolver') {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const profile = {
      bolt_rifle:      { v: 0.16,  dur: 0.28, cut: 2800, f0: 140 },
      lever_rifle:     { v: 0.13,  dur: 0.20, cut: 2300, f0: 170 },
      machine_gun:     { v: 0.125, dur: 0.115, cut: 3150, f0: 175 },
      revolver:        { v: 0.115, dur: 0.18, cut: 2100, f0: 195 },
      snub_revolver:   { v: 0.125, dur: 0.16, cut: 2500, f0: 215 },
      semi_pistol:     { v: 0.10,  dur: 0.13, cut: 2900, f0: 245 },
      derringer:       { v: 0.095, dur: 0.12, cut: 3100, f0: 270 },
      target_revolver: { v: 0.075, dur: 0.11, cut: 3400, f0: 320 },
    }[kind] || { v: 0.11, dur: 0.18, cut: 2100, f0: 195 };
    const v = profile.v * this._vols.master * this._vols.sfx;
    const dur = profile.dur;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.2));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(profile.cut, now);
    flt.frequency.exponentialRampToValueAtTime(280, now + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
    src.connect(flt).connect(g).connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);

    const punch = ctx.createOscillator();
    const pg = ctx.createGain();
    punch.type = 'triangle';
    punch.frequency.setValueAtTime(profile.f0, now);
    punch.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    pg.gain.setValueAtTime(v * 0.9, now);
    pg.gain.exponentialRampToValueAtTime(0.0005, now + 0.12);
    punch.connect(pg).connect(ctx.destination);
    punch.start(now);
    punch.stop(now + 0.14);
  }

  playBalloonPop() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.065);
    g.gain.setValueAtTime(0.11 * this._vols.master * this._vols.sfx, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.08);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);

    const sparkle = ctx.createOscillator();
    const sg = ctx.createGain();
    sparkle.type = 'triangle';
    sparkle.frequency.setValueAtTime(1174.66, now + 0.03);
    sparkle.frequency.setValueAtTime(1567.98, now + 0.08);
    sg.gain.setValueAtTime(0.045 * this._vols.master * this._vols.sfx, now + 0.03);
    sg.gain.exponentialRampToValueAtTime(0.0005, now + 0.22);
    sparkle.connect(sg).connect(ctx.destination);
    sparkle.start(now + 0.03);
    sparkle.stop(now + 0.24);
  }

  playReload() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.065 * this._vols.master * this._vols.sfx;
    [320, 480, 620].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now + i * 0.09);
      g.gain.setValueAtTime(v, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.09 + 0.055);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.07);
    });
  }

  playGiftChime() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.075 * this._vols.master * this._vols.sfx;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.065);
      g.gain.setValueAtTime(0.0005, now + i * 0.065);
      g.gain.linearRampToValueAtTime(v, now + i * 0.065 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.065 + 0.42);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.45);
    });
  }

  playWhistle() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.05 * this._vols.master * this._vols.sfx;
    [523.25, 659.25].forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(v, now + 0.04);
      g.gain.setValueAtTime(v * 0.85, now + 0.34);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.56);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
    });
  }

  playPrizeFanfare() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.085 * this._vols.master * this._vols.sfx;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.068);
      g.gain.setValueAtTime(0.0006, now + i * 0.068);
      g.gain.linearRampToValueAtTime(v, now + i * 0.068 + 0.016);
      g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.068 + 0.62);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.068);
      osc.stop(now + i * 0.068 + 0.66);
    });
  }

  playStationBell() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.075 * this._vols.master * this._vols.sfx;
    [880, 1318.5, 2217].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(v / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 1.15);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  }

  playTrainWhistle() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.055 * this._vols.master * this._vols.sfx;
    [329.63, 415.3, 493.88].forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1100, now);
      osc.frequency.setValueAtTime(f * 0.98, now);
      osc.frequency.linearRampToValueAtTime(f, now + 0.14);
      g.gain.setValueAtTime(0.0004, now);
      g.gain.linearRampToValueAtTime(v, now + 0.18);
      g.gain.setValueAtTime(v * 0.85, now + 0.95);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 1.6);
      osc.connect(lp).connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.65);
    });
  }

  playBoosterIgnite() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.065 * this._vols.master * this._vols.sfx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 1.4);
    g.gain.setValueAtTime(0.0004, now);
    g.gain.linearRampToValueAtTime(v, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0004, now + 1.85);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.9);
  }

  playReunionChime() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.08 * this._vols.master * this._vols.sfx;
    [392, 493.88, 587.33, 783.99, 987.77, 1174.66].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.11);
      g.gain.setValueAtTime(0.0005, now + i * 0.11);
      g.gain.linearRampToValueAtTime(v, now + i * 0.11 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0004, now + i * 0.11 + 1.45);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 1.5);
    });
  }

  playCrosswalkChirp() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.022 * this._vols.master * this._vols.sfx;
    [1318.5, 1568.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      g.gain.setValueAtTime(0.0004, now + i * 0.14);
      g.gain.linearRampToValueAtTime(v, now + i * 0.14 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0004, now + i * 0.14 + 0.11);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.13);
    });
  }

  playFountainWish() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.055 * this._vols.master * this._vols.sfx;
    [1046.5, 1318.5, 1568.0, 2093.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + 0.25 + i * 0.065);
      g.gain.setValueAtTime(0.0004, now + 0.25 + i * 0.065);
      g.gain.linearRampToValueAtTime(v, now + 0.25 + i * 0.065 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 0.25 + i * 0.065 + 0.48);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + 0.25 + i * 0.065);
      osc.stop(now + 0.25 + i * 0.065 + 0.52);
    });
  }

  playTrainHorn() {
    const ctx = this.base.ctx;
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const v = 0.032 * this._vols.master * this._vols.ambience;
    [293.66, 369.99].forEach((freq) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0004, now);
      g.gain.linearRampToValueAtTime(v, now + 0.14);
      g.gain.setValueAtTime(v, now + 0.55);
      g.gain.exponentialRampToValueAtTime(0.0004, now + 1.15);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  }

  playClick() { this.base.playClick(); }
  playDialogueBlip(p = 1.0) { this.base.playDialogueBlip(p); }
  playMoo() { this.base.playMoo(); }
  playCowBell() { this.base.playCowBell(0.75); }
  playBlowCandle() { this.base.playBlowCandle(); }
  playCakeSlice() { this.base.playCakeSlice(); }
  playFirework() { this.base.playFirework(); }
  playBirthdayMelody() { this.base.playBirthdayMelody(); }

  dispose() {
    this.stopEngine();
    this.stopRooftopMusic();
    this.stopCarouselMusic();
    if (this._birdTimer) {
      clearInterval(this._birdTimer);
      this._birdTimer = null;
    }
    this.base.dispose();
  }
}
