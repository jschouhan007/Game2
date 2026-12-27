/**
 * Procedural Web Audio sound synthesizer for Operation: Find Jaiuu!
 * Includes action SFX, surface-aware footsteps, and gentle city-specific
 * ambient soundscapes — zero external audio file requests.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.unlocked = false;
    this.chugInterval = null;
    this.shiverInterval = null;
    this.ambienceInterval = null;
    this.ambienceGain = null;
    this.ambienceNoise = null;
    this.ambienceDrone = null;
    this.ambienceCityId = null;
    this.ambienceContext = { nearWater: false, nearPark: false };
    this._ambienceTick = 0;
    this.musicInterval = null;
    this.musicGain = null;
    this._musicStep = 0;
    this.rainNoise = null;
    this.rainGain = null;
    this.weather = 'clear';
    this.musicVol = 0.45;
    this.sfxVol = 0.85;
    this.ambienceVol = 0.55;
  }

  setVolumes({ musicVol, sfxVol, ambienceVol } = {}) {
    if (typeof musicVol === 'number') this.musicVol = Math.max(0, Math.min(1, musicVol));
    if (typeof sfxVol === 'number') this.sfxVol = Math.max(0, Math.min(1, sfxVol));
    if (typeof ambienceVol === 'number') this.ambienceVol = Math.max(0, Math.min(1, ambienceVol));
    if (this.ambienceGain && this.ctx) {
      this.ambienceGain.gain.setTargetAtTime(this.ambienceVol, this.ctx.currentTime, 0.1);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVol * 0.16, this.ctx.currentTime, 0.12);
    }
    if (this.rainGain && this.ctx) {
      const targetRain = this.weather === 'drizzle' ? this.ambienceVol * 0.16 : 0;
      this.rainGain.gain.setTargetAtTime(targetRain, this.ctx.currentTime, 0.15);
    }
  }

  setWeatherAudio(mode = 'clear') {
    this.weather = mode;
    if (this.rainGain && this.ctx) {
      const targetRain = mode === 'drizzle' ? this.ambienceVol * 0.16 : 0;
      this.rainGain.gain.setTargetAtTime(targetRain, this.ctx.currentTime, 0.2);
    }
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    if (this.ambienceCityId && !this.muted && !this.ambienceInterval) {
      this.startCityAmbience(this.ambienceCityId);
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.muted) {
      this.stopTrainChug();
      this.stopShiver();
      this._pauseAmbienceNodes();
    } else if (this.ambienceCityId) {
      this.startCityAmbience(this.ambienceCityId);
    }
  }

  _ready() {
    if (this.muted) return false;
    if (!this.ctx) this.unlock();
    return this.ctx && this.ctx.state !== 'closed';
  }

  _noiseBuffer(duration = 0.5) {
    const sr = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sr * duration));
    const buf = this.ctx.createBuffer(1, length, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  _pinkNoiseBuffer(duration = 3.0) {
    const sr = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sr * duration));
    const buf = this.ctx.createBuffer(1, length, sr);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
    return buf;
  }

  _pauseAmbienceNodes() {
    if (this.ambienceInterval) {
      window.clearInterval(this.ambienceInterval);
      this.ambienceInterval = null;
    }
    if (this.ambienceNoise) {
      try { this.ambienceNoise.stop(); } catch {}
      this.ambienceNoise = null;
    }
    if (this.ambienceDrone) {
      try { this.ambienceDrone.stop(); } catch {}
      this.ambienceDrone = null;
    }
    if (this.ambienceGain) {
      try { this.ambienceGain.disconnect(); } catch {}
      this.ambienceGain = null;
    }
    if (this.musicInterval) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    if (this.musicGain) {
      try { this.musicGain.disconnect(); } catch {}
      this.musicGain = null;
    }
    if (this.rainNoise) {
      try { this.rainNoise.stop(); } catch {}
      this.rainNoise = null;
    }
    if (this.rainGain) {
      try { this.rainGain.disconnect(); } catch {}
      this.rainGain = null;
    }
  }

  stopCityAmbience() {
    this.ambienceCityId = null;
    this._pauseAmbienceNodes();
  }

  setAmbienceContext(ctx = {}) {
    this.ambienceContext = {
      nearWater: !!ctx.nearWater,
      nearPark: !!ctx.nearPark,
    };
  }

  startCityAmbience(cityId) {
    this.ambienceCityId = cityId;
    this._pauseAmbienceNodes();
    if (this.muted || !this.unlocked || !this.ctx || this.ctx.state === 'closed') return;

    // Gentle continuous bed tailored to each city's time-of-day & setting
    const master = this.ctx.createGain();
    master.gain.value = 0.0;
    master.connect(this.ctx.destination);
    master.gain.linearRampToValueAtTime(this.ambienceVol, this.ctx.currentTime + 0.9);
    this.ambienceGain = master;

    // Optional light drizzle rain noise bed
    const rSrc = this.ctx.createBufferSource();
    rSrc.buffer = this._pinkNoiseBuffer(3.0);
    rSrc.loop = true;
    const rFilter = this.ctx.createBiquadFilter();
    rFilter.type = 'highpass';
    rFilter.frequency.value = 1150;
    const rGain = this.ctx.createGain();
    rGain.gain.value = this.weather === 'drizzle' ? this.ambienceVol * 0.16 : 0;
    rSrc.connect(rFilter).connect(rGain).connect(this.ctx.destination);
    rSrc.start();
    this.rainNoise = rSrc;
    this.rainGain = rGain;

    // Gentle procedural city melody bed
    this._startCityMusic(cityId);

    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = this._pinkNoiseBuffer(4.0);
    noiseSrc.loop = true;

    const filter = this.ctx.createBiquadFilter();
    const nGain = this.ctx.createGain();
    if (cityId === 'indore') {
      filter.type = 'bandpass';
      filter.frequency.value = 620;
      filter.Q.value = 0.55;
      nGain.gain.value = 0.048; // lively warm bazaar murmur
    } else if (cityId === 'khandwa') {
      filter.type = 'bandpass';
      filter.frequency.value = 480;
      filter.Q.value = 0.7;
      nGain.gain.value = 0.036; // warm sunset breeze
    } else if (cityId === 'jalandhar') {
      filter.type = 'lowpass';
      filter.frequency.value = 720;
      nGain.gain.value = 0.034; // festive twilight hush
    } else if (cityId === 'eastwood') {
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      filter.Q.value = 0.8;
      nGain.gain.value = 0.022; // gentle evening breeze
    } else {
      filter.type = 'bandpass';
      filter.frequency.value = 780;
      filter.Q.value = 0.75;
      nGain.gain.value = 0.028; // crisp Betma morning breeze
    }
    noiseSrc.connect(filter).connect(nGain).connect(master);
    noiseSrc.start();
    this.ambienceNoise = noiseSrc;

    // Subtle warm tanpura-inspired drone for festive Jalandhar & peaceful Eastwood
    if (cityId === 'jalandhar' || cityId === 'eastwood') {
      const drone = this.ctx.createOscillator();
      const dFilter = this.ctx.createBiquadFilter();
      const dGain = this.ctx.createGain();
      drone.type = 'triangle';
      drone.frequency.value = cityId === 'jalandhar' ? 146.83 : 196.0;
      dFilter.type = 'lowpass';
      dFilter.frequency.value = 320;
      dGain.gain.value = cityId === 'jalandhar' ? 0.014 : 0.01;
      drone.connect(dFilter).connect(dGain).connect(master);
      drone.start();
      this.ambienceDrone = drone;
    }

    this._ambienceTick = 0;
    this.ambienceInterval = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.ambienceGain) return;
      this._ambienceTick++;
      const t = this.ctx.currentTime;
      const cid = this.ambienceCityId;

      // Water chimes near Gurudwara Sarovar
      if (this.ambienceContext.nearWater && Math.random() < 0.45) {
        this._softChime(523.25 * (Math.random() < 0.5 ? 1 : 1.125), 0.026, 1.4);
      }

      // Light playful park chime near Children's Park
      if (this.ambienceContext.nearPark && Math.random() < 0.35) {
        const pNotes = [659.25, 783.99, 880.0, 1046.5];
        this._softChime(pNotes[Math.floor(Math.random() * pNotes.length)], 0.018, 0.36);
      }

      if (cid === 'betma') {
        if (Math.random() < 0.52) this._birdChirp(t);
        if (this._ambienceTick % 7 === 0) this._softChime(440, 0.022, 1.9); // distant temple bell
      } else if (cid === 'indore') {
        if (Math.random() < 0.32) this._softChime(1046.5 + Math.random() * 180, 0.014, 0.25); // vendor bell
        if (Math.random() < 0.28) this._birdChirp(t);
      } else if (cid === 'khandwa') {
        if (Math.random() < 0.34) this._birdChirp(t, 0.85);
        if (this._ambienceTick % 9 === 0) this._softChime(293.66, 0.024, 2.2); // Ghanta Ghar toll
        if (Math.random() < 0.22) this._cricketPulse(t);
      } else if (cid === 'jalandhar') {
        if (this._ambienceTick % 5 === 0) {
          const pent = [293.66, 329.63, 392.0, 440.0, 587.33];
          this._softChime(pent[Math.floor(Math.random() * pent.length)], 0.018, 1.1);
        }
        if (Math.random() < 0.25) this._cricketPulse(t);
      } else if (cid === 'eastwood') {
        if (Math.random() < 0.58) this._cricketPulse(t);
        if (this._ambienceTick % 8 === 0) {
          this._softChime(Math.random() < 0.5 ? 587.33 : 659.25, 0.014, 1.5);
        }
      }
    }, 1100);
  }

  _birdChirp(t, pitchScale = 1) {
    if (!this.ambienceGain) return;
    const base = (1950 + Math.random() * 900) * pitchScale;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.38, t + 0.055);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.13);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.016, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    osc.connect(g).connect(this.ambienceGain);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  _cricketPulse(t) {
    if (!this.ambienceGain) return;
    const f = 3850 + Math.random() * 520;
    for (let i = 0; i < 3; i++) {
      const st = t + i * 0.07;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.008, st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.05);
      osc.connect(g).connect(this.ambienceGain);
      osc.start(st);
      osc.stop(st + 0.055);
    }
  }

  _softChime(freq, vol = 0.02, dur = 1.4) {
    if (!this.ambienceGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ambienceGain);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  _startCityMusic(cityId) {
    if (this.musicInterval) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const mGain = this.ctx.createGain();
    mGain.gain.value = this.musicVol * 0.16;
    mGain.connect(this.ctx.destination);
    this.musicGain = mGain;
    this._musicStep = 0;

    // Tailored calm scales & tempos per Indian city
    const tracks = {
      betma: { tempo: 540, wave: 'sine', notes: [293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 0] },
      indore: { tempo: 410, wave: 'triangle', notes: [392.0, 440.0, 493.88, 587.33, 523.25, 440.0, 392.0, 493.88] },
      khandwa: { tempo: 510, wave: 'triangle', notes: [261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 0] },
      jalandhar: { tempo: 360, wave: 'triangle', notes: [293.66, 392.0, 440.0, 587.33, 440.0, 392.0, 329.63, 392.0] },
      eastwood: { tempo: 620, wave: 'sine', notes: [261.63, 329.63, 392.0, 493.88, 523.25, 493.88, 392.0, 329.63] },
    };
    const cfg = tracks[cityId] || tracks.betma;

    this.musicInterval = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.musicGain || this.musicVol < 0.01) return;
      const step = this._musicStep++;
      const freq = cfg.notes[step % cfg.notes.length];
      const now = this.ctx.currentTime;

      if (freq > 0) {
        const osc = this.ctx.createOscillator();
        const flt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = cfg.wave;
        osc.frequency.setValueAtTime(freq, now);
        flt.type = 'lowpass';
        flt.frequency.value = cityId === 'eastwood' ? 900 : 1250;
        const dur = (cfg.tempo / 1000) * 1.65;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.28, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(flt).connect(g).connect(this.musicGain);
        osc.start(now);
        osc.stop(now + dur + 0.04);
      }

      // Soft warm Punjabi dhol pulse in Jalandhar
      if (cityId === 'jalandhar' && (step % 4 === 0 || step % 4 === 2)) {
        const dOsc = this.ctx.createOscillator();
        const dg = this.ctx.createGain();
        dOsc.type = 'sine';
        dOsc.frequency.setValueAtTime(step % 4 === 0 ? 110 : 148, now);
        dOsc.frequency.exponentialRampToValueAtTime(58, now + 0.12);
        dg.gain.setValueAtTime(step % 4 === 0 ? 0.24 : 0.14, now);
        dg.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
        dOsc.connect(dg).connect(this.musicGain);
        dOsc.start(now);
        dOsc.stop(now + 0.16);
      }
    }, cfg.tempo);
  }

  playTempleBell() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const v = 0.14 * this.sfxVol;
    const partials = [
      { f: 392.0, amp: 1.0, dur: 2.6 },
      { f: 784.0, amp: 0.45, dur: 1.9 },
      { f: 1175.0, amp: 0.25, dur: 1.2 },
      { f: 1620.0, amp: 0.12, dur: 0.8 },
    ];
    partials.forEach(({ f, amp, dur }) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(v * amp, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  playTicketStamp() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const thud = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(190, now);
    thud.frequency.exponentialRampToValueAtTime(55, now + 0.1);
    g.gain.setValueAtTime(0.26 * this.sfxVol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    thud.connect(g).connect(this.ctx.destination);
    thud.start(now);
    thud.stop(now + 0.14);

    const click = this.ctx.createBufferSource();
    click.buffer = this._noiseBuffer(0.06);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.18 * this.sfxVol, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    click.connect(bp).connect(cg).connect(this.ctx.destination);
    click.start(now);
  }

  playDiyaFloat() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.075 * this.sfxVol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }

  playDialogueBlip(pitch = 1.0) {
    if (!this._ready() || this.sfxVol < 0.02) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime((420 + (Math.random() - 0.5) * 90) * pitch, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.032 * this.sfxVol, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playWhistle() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    // Note 1: bright upward "fweet!"
    const osc1 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1180, now);
    osc1.frequency.exponentialRampToValueAtTime(1860, now + 0.14);
    osc1.frequency.exponentialRampToValueAtTime(1640, now + 0.22);
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(0.11 * this.sfxVol, now + 0.025);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc1.connect(g1).connect(this.ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.27);

    // Note 2: cheerful rising call "fweeeet!"
    const t2 = now + 0.22;
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1520, t2);
    osc2.frequency.exponentialRampToValueAtTime(2280, t2 + 0.16);
    osc2.frequency.exponentialRampToValueAtTime(1960, t2 + 0.34);
    g2.gain.setValueAtTime(0.0001, t2);
    g2.gain.linearRampToValueAtTime(0.13 * this.sfxVol, t2 + 0.03);
    g2.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.37);
    osc2.connect(g2).connect(this.ctx.destination);
    osc2.start(t2);
    osc2.stop(t2 + 0.4);
  }

  playFootstep(surface = 'stone') {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.075);
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    if (surface === 'marble') {
      filter.type = 'bandpass';
      filter.frequency.value = 1480 + (Math.random() - 0.5) * 180;
      filter.Q.value = 2.6;
      gain.gain.setValueAtTime(0.045, now);
    } else if (surface === 'grass') {
      filter.type = 'bandpass';
      filter.frequency.value = 640 + (Math.random() - 0.5) * 120;
      filter.Q.value = 0.9;
      gain.gain.setValueAtTime(0.028, now);
    } else if (surface === 'sand') {
      filter.type = 'highpass';
      filter.frequency.value = 1100;
      gain.gain.setValueAtTime(0.025, now);
    } else {
      // Cobblestone / concrete platform
      filter.type = 'bandpass';
      filter.frequency.value = 920 + (Math.random() - 0.5) * 160;
      filter.Q.value = 1.6;
      gain.gain.setValueAtTime(0.036, now);
    }
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now);
  }

  playBirdScatter() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const st = now + i * 0.055;
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuffer(0.09);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1200 + i * 180;
      bp.Q.value = 1.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.065, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.08);
      src.connect(bp).connect(g).connect(this.ctx.destination);
      src.start(st);
    }
  }

  playSipBite() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  playCameraShutter() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const click = this.ctx.createBufferSource();
    click.buffer = this._noiseBuffer(0.055);
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    click.connect(hp).connect(g).connect(this.ctx.destination);
    click.start(now);

    const click2 = this.ctx.createBufferSource();
    click2.buffer = this._noiseBuffer(0.045);
    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.16, now + 0.065);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    click2.connect(hp).connect(g2).connect(this.ctx.destination);
    click2.start(now + 0.065);
  }

  playNoteRustle() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.22);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2100, now);
    bp.frequency.exponentialRampToValueAtTime(1200, now + 0.2);
    bp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(bp).connect(g).connect(this.ctx.destination);
    src.start(now);
  }

  playStationChime() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    // Gentle 3-note Indian Railways station chime
    [587.33, 440.0, 659.25].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.24;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.085, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  playParkLaugh() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  playClick() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playJump(isDouble = false) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = isDouble ? 360 : 250;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.1, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playDash() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.24);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.22);
    filter.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now);
  }

  playMoo() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.linearRampToValueAtTime(152, now + 0.25);
    osc.frequency.linearRampToValueAtTime(110, now + 0.72);
    osc2.frequency.setValueAtTime(250, now);
    osc2.frequency.linearRampToValueAtTime(220, now + 0.72);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(360, now);
    filter.frequency.linearRampToValueAtTime(620, now + 0.25);
    filter.frequency.linearRampToValueAtTime(240, now + 0.72);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.08);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.76);
    osc2.stop(now + 0.76);
  }

  playCowBell(intensity = 0.7) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.02, Math.min(0.14, 0.085 * intensity));
    const base = 610 + (Math.random() - 0.5) * 48;
    const partials = [
      { f: base, type: 'triangle', amp: 1.0, dur: 0.24 },
      { f: base * 1.49, type: 'triangle', amp: 0.55, dur: 0.19 },
      { f: base * 2.04, type: 'sine', amp: 0.25, dur: 0.12 },
    ];
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 980;
    bp.Q.value = 1.6;
    bp.connect(this.ctx.destination);

    partials.forEach(({ f, type, amp, dur }) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.985, now + dur);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol * amp, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain).connect(bp);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    });
  }

  playKettleRage() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(2250, now + 0.9);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 1.08);

    const hiss = this.ctx.createBufferSource();
    hiss.buffer = this._noiseBuffer(1.0);
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2400, now);
    const hGain = this.ctx.createGain();
    hGain.gain.setValueAtTime(0.001, now);
    hGain.gain.linearRampToValueAtTime(0.09, now + 0.25);
    hGain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    hiss.connect(hp).connect(hGain).connect(this.ctx.destination);
    hiss.start(now);

    [0.12, 0.42, 0.72].forEach((offset) => {
      const thud = this.ctx.createOscillator();
      const tGain = this.ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(140, now + offset);
      thud.frequency.exponentialRampToValueAtTime(42, now + offset + 0.16);
      tGain.gain.setValueAtTime(0.24, now + offset);
      tGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
      thud.connect(tGain).connect(this.ctx.destination);
      thud.start(now + offset);
      thud.stop(now + offset + 0.2);
    });
  }

  startShiver() {
    this.stopShiver();
    if (!this._ready()) return;
    this.shiverInterval = window.setInterval(() => {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      const pitch = 920 + Math.random() * 480;
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(400, now + 0.025);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    }, 68);
  }

  stopShiver() {
    if (this.shiverInterval) {
      window.clearInterval(this.shiverInterval);
      this.shiverInterval = null;
    }
  }

  playTrainHorn() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const freqs = [246.94, 311.13, 369.99];
    const blasts = [
      { t: 0, d: 0.72 },
      { t: 0.88, d: 1.05 },
    ];
    blasts.forEach(({ t, d }) => {
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = idx === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f * 0.992, now + t);
        osc.frequency.linearRampToValueAtTime(f, now + t + 0.08);
        filter.type = 'lowpass';
        filter.frequency.value = 1150;
        gain.gain.setValueAtTime(0.001, now + t);
        gain.gain.linearRampToValueAtTime(0.065, now + t + 0.09);
        gain.gain.setValueAtTime(0.06, now + t + d - 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + t + d);
        osc.connect(filter).connect(gain).connect(this.ctx.destination);
        osc.start(now + t);
        osc.stop(now + t + d + 0.03);
      });
    });
  }

  startTrainChug() {
    this.stopTrainChug();
    if (!this._ready()) return;
    let step = 0;
    this.chugInterval = window.setInterval(() => {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuffer(0.09);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = step % 2 === 0 ? 520 : 680;
      filter.Q.value = 1.4;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(step % 4 === 0 ? 0.09 : 0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(now);
      step++;
    }, 150);
  }

  stopTrainChug() {
    if (this.chugInterval) {
      window.clearInterval(this.chugInterval);
      this.chugInterval = null;
    }
  }

  playCupcake() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      gain.gain.setValueAtTime(0.09, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.18);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.2);
    });
  }

  playChestOpen() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.075;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  playHurt() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.24);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playBubblePop() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.065);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playBlowCandle() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.45);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.linearRampToValueAtTime(420, now + 0.42);
    filter.Q.value = 1.1;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now);
  }

  playCakeSlice() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const shimmer = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(880, now);
    shimmer.frequency.exponentialRampToValueAtTime(1760, now + 0.25);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    shimmer.connect(gain).connect(this.ctx.destination);
    shimmer.start(now);
    shimmer.stop(now + 0.46);
  }

  playFirework() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(0.65);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600, now);
    lp.frequency.exponentialRampToValueAtTime(180, now + 0.62);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.64);
    src.connect(lp).connect(gain).connect(this.ctx.destination);
    src.start(now);
  }

  playBirthdayMelody() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const melody = [
      [392.0, 0.0, 0.24],
      [392.0, 0.26, 0.18],
      [440.0, 0.46, 0.42],
      [392.0, 0.92, 0.42],
      [523.25, 1.38, 0.42],
      [493.88, 1.84, 0.72],
    ];
    melody.forEach(([f, t, d]) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + t);
      gain.gain.setValueAtTime(0.001, now + t);
      gain.gain.linearRampToValueAtTime(0.1, now + t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t + d);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now + t);
      osc.stop(now + t + d + 0.03);
    });
  }

  dispose() {
    this.stopTrainChug();
    this.stopShiver();
    this.stopCityAmbience();
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }
}
