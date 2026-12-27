// 100% procedural Web Audio synthesizer — zero external audio dependencies

class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private riverGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private muted = false;
  private masterVol = 0.75;
  private musicVol = 0.55;
  private sfxVol = 0.8;
  private noteIndex = 0;
  private chirpCooldown = 3.5;
  private giggleCooldown = 9.0;

  private melody = [
    523.25, 659.25, 783.99, 987.77, // Cmaj7
    587.33, 739.99, 880.0, 739.99,  // D / warm sparkle
    493.88, 659.25, 783.99, 659.25, // Em7
    440.0, 523.25, 659.25, 783.99,  // Am7
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.riverGain = this.ctx.createGain();
      this.rainGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.riverGain.connect(this.ambientGain);
      this.rainGain.connect(this.ambientGain);
      this.ambientGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.riverGain.gain.value = 0;
      this.rainGain.gain.value = 0;
      this.initNoiseBeds();
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private initNoiseBeds() {
    const ctx = this.ctx;
    if (!ctx || !this.riverGain || !this.rainGain) return;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Gentle pink-ish noise buffer
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.14) * 0.45;
    }

    const riverSrc = ctx.createBufferSource();
    riverSrc.buffer = buf;
    riverSrc.loop = true;
    const riverFilter = ctx.createBiquadFilter();
    riverFilter.type = 'bandpass';
    riverFilter.frequency.value = 620;
    riverFilter.Q.value = 0.65;
    riverSrc.connect(riverFilter);
    riverFilter.connect(this.riverGain);
    riverSrc.start();

    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 1400;
    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    rainSrc.start();
  }

  public unlock() {
    this.ensureContext();
    this.startMusicLoop();
  }

  public setSettings(master: number, music: number, sfx: number, muted: boolean) {
    this.masterVol = master;
    this.musicVol = music;
    this.sfxVol = sfx;
    this.muted = muted;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVol, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.musicVol * 0.2, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol * 0.35, now, 0.04);
    this.ambientGain.gain.setTargetAtTime(this.sfxVol * 0.26, now, 0.08);
  }

  // Smooth spatial ambience updates driven by Jeetu's position & active weather
  public updateAmbience(dt: number, riverProximity: number, kidsProximity: number, isRaining: boolean, isNight: boolean) {
    const ctx = this.ctx;
    if (!ctx || !this.riverGain || !this.rainGain || ctx.state !== 'running' || this.muted) return;
    const now = ctx.currentTime;
    this.riverGain.gain.setTargetAtTime(0.05 + riverProximity * 0.55, now, 0.16);
    this.rainGain.gain.setTargetAtTime(isRaining ? 0.42 : 0.0, now, 0.25);

    this.chirpCooldown -= dt;
    if (this.chirpCooldown <= 0 && !isRaining) {
      this.chirpCooldown = isNight ? 5.5 + Math.random() * 5.0 : 3.2 + Math.random() * 4.2;
      if (isNight) {
        this.playCricketChirp();
      } else {
        this.playBirdChirp();
      }
    }

    if (kidsProximity > 0.25) {
      this.giggleCooldown -= dt;
      if (this.giggleCooldown <= 0) {
        this.giggleCooldown = 7.5 + Math.random() * 5.0;
        this.playKidsGiggle(kidsProximity);
      }
    }
  }

  private playBirdChirp() {
    const base = 1850 + Math.random() * 650;
    this.playTone(base, 0.09, 'sine', 0, 0.08, base * 1.32);
    this.playTone(base * 1.15, 0.1, 'sine', 0.12, 0.06, base * 0.96);
  }

  private playCricketChirp() {
    const f = 3200 + Math.random() * 400;
    this.playTone(f, 0.05, 'sine', 0, 0.03);
    this.playTone(f, 0.05, 'sine', 0.08, 0.03);
  }

  private playKidsGiggle(prox: number) {
    const v = 0.065 * prox;
    this.playTone(680, 0.08, 'triangle', 0, v, 860);
    this.playTone(790, 0.08, 'triangle', 0.11, v * 0.9, 980);
    this.playTone(910, 0.1, 'sine', 0.22, v * 0.85, 1120);
  }

  private startMusicLoop() {
    if (this.musicTimer !== null) return;
    const playStep = () => {
      const ctx = this.ctx;
      if (ctx && this.musicGain && ctx.state === 'running' && !this.muted && this.musicVol > 0.01) {
        const freq = this.melody[this.noteIndex % this.melody.length];
        this.noteIndex++;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(freq * 2, now);
        const overGain = ctx.createGain();
        overGain.gain.setValueAtTime(0.08, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.28, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.85);
        osc.connect(gain);
        overtone.connect(overGain);
        overGain.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        overtone.start(now);
        osc.stop(now + 1.9);
        overtone.stop(now + 1.9);
      }
      this.musicTimer = window.setTimeout(playStep, 820);
    };
    this.musicTimer = window.setTimeout(playStep, 400);
  }

  public stopMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', startOffset = 0, vol = 0.4, endFreq?: number) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playFootstep(surface: 'grass' | 'wood' | 'stone' | 'splash') {
    if (surface === 'wood') {
      this.playTone(175 + Math.random() * 25, 0.055, 'triangle', 0, 0.11, 110);
    } else if (surface === 'stone') {
      this.playTone(340 + Math.random() * 55, 0.04, 'triangle', 0, 0.08, 190);
    } else if (surface === 'splash') {
      this.playTone(580 + Math.random() * 140, 0.08, 'sine', 0, 0.09, 260);
    } else {
      this.playTone(115 + Math.random() * 20, 0.05, 'sine', 0, 0.055, 78);
    }
  }

  public playSplash() {
    this.playTone(440, 0.14, 'sine', 0, 0.22, 180);
    this.playTone(720, 0.12, 'triangle', 0.05, 0.14, 310);
  }

  public playPetMochi() {
    this.playTone(520, 0.11, 'sine', 0, 0.22, 680);
    this.playTone(780, 0.16, 'sine', 0.08, 0.18, 980);
  }

  public playHarvest() {
    this.playTone(494, 0.12, 'triangle', 0, 0.24, 659);
    this.playTone(659, 0.16, 'sine', 0.07, 0.24, 880);
    this.playTone(987, 0.24, 'triangle', 0.13, 0.2);
  }

  public playUiTap() {
    this.playTone(620, 0.08, 'triangle', 0, 0.25, 760);
  }

  public playCollect() {
    this.playTone(587.33, 0.16, 'sine', 0, 0.35, 659.25);
    this.playTone(880, 0.26, 'triangle', 0.07, 0.28, 1174.66);
  }

  public playPetal() {
    this.playTone(659.25, 0.18, 'sine', 0, 0.28);
    this.playTone(880, 0.22, 'sine', 0.06, 0.25);
    this.playTone(1318.5, 0.35, 'triangle', 0.12, 0.22);
  }

  public playStarFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.55, idx % 2 === 0 ? 'sine' : 'triangle', idx * 0.09, 0.32);
    });
  }

  public playGiftOpen() {
    this.playTone(440, 0.16, 'triangle', 0, 0.32, 659);
    this.playTone(554.37, 0.18, 'sine', 0.08, 0.3, 880);
    this.playTone(659.25, 0.32, 'sine', 0.16, 0.35, 1318.5);
  }

  public playHop() {
    this.playTone(260, 0.07, 'sine', 0, 0.14, 420);
  }

  public playCandle() {
    this.playTone(740, 0.14, 'sine', 0, 0.22, 987);
    this.playTone(1174.66, 0.22, 'triangle', 0.05, 0.16);
  }

  public playBalloonPop() {
    this.playTone(520, 0.08, 'sine', 0, 0.34, 180);
    this.playTone(900, 0.05, 'triangle', 0.02, 0.2, 420);
  }

  public playFirework() {
    this.playTone(200, 0.18, 'sawtooth', 0, 0.12, 850);
    this.playTone(980, 0.25, 'triangle', 0.16, 0.24, 340);
    this.playTone(1480, 0.32, 'sine', 0.2, 0.2, 660);
  }
}

export const audio = new CozyAudioEngine();
