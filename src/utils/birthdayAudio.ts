/**
 * Lightweight Web Audio synthesizer for the Grand Finale Birthday Celebration:
 * - Cheerful music-box "Happy Birthday" melody (or optional custom audio URL)
 * - Rhythmic crowd clapping during the song
 * - Candle blow-out whoosh & cake slice swoosh
 * - Crowd cheer burst & optional guest voice-note playback
 */

import { MuseumMusicThemeId } from '../data/birthdayFinaleConfig';

class BirthdayAudioManager {
  private ctx: AudioContext | null = null;
  private activeSongEl: HTMLAudioElement | null = null;
  private activeVoiceEl: HTMLAudioElement | null = null;
  private activeMuseumEl: HTMLAudioElement | null = null;
  private activeMuseumTimer: number | null = null;
  private activeMuseumTheme: MuseumMusicThemeId | null = null;
  private melodyTimers: number[] = [];
  private clapInterval: number | null = null;
  private danceTimer: number | null = null;
  private muted = false;

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.activeSongEl) this.activeSongEl.muted = m;
    if (this.activeVoiceEl) this.activeVoiceEl.muted = m;
    if (this.activeMuseumEl) this.activeMuseumEl.muted = m;
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctor) this.ctx = new Ctor();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, delaySec: number, durSec: number, gainPeak = 0.08, type: OscillatorType = 'triangle') {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durSec + 0.03);
  }

  public playClap() {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufSize = Math.floor(ctx.sampleRate * 0.075);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.25));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1150 + Math.random() * 450;
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public playSurpriseShout() {
    if (this.muted) return;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => this.playTone(f, i * 0.04, 0.72, 0.09, 'triangle'));
    // Brief festive cheer shimmer
    for (let i = 0; i < 6; i++) {
      window.setTimeout(() => this.playClap(), i * 110);
    }
  }

  public playBirthdaySong(customUrl?: string) {
    this.stopAllMusic();
    if (customUrl && customUrl.trim().length > 0) {
      const el = new Audio(customUrl);
      el.muted = this.muted;
      el.volume = 0.65;
      el.play().catch(() => {});
      this.activeSongEl = el;
    } else {
      // Classic "Happy Birthday" notes in C major (music-box style!)
      const notes: [number, number][] = [
        [261.63, 0.3], [261.63, 0.15], [293.66, 0.45], [261.63, 0.45], [349.23, 0.45], [329.63, 0.85],
        [261.63, 0.3], [261.63, 0.15], [293.66, 0.45], [261.63, 0.45], [392.0, 0.45], [349.23, 0.85],
        [261.63, 0.3], [261.63, 0.15], [523.25, 0.45], [440.0, 0.45], [349.23, 0.45], [329.63, 0.45], [293.66, 0.72],
        [466.16, 0.3], [466.16, 0.15], [440.0, 0.45], [349.23, 0.45], [392.0, 0.45], [349.23, 0.95],
      ];
      let t = 0;
      for (const [freq, dur] of notes) {
        this.playTone(freq, t, dur * 0.92, 0.085, 'sine');
        this.playTone(freq * 2, t, dur * 0.55, 0.025, 'triangle');
        t += dur;
      }
    }

    // Crowd clapping rhythm softly alongside song
    this.clapInterval = window.setInterval(() => {
      this.playClap();
    }, 520);
    const stopTimer = window.setTimeout(() => {
      if (this.clapInterval !== null) {
        window.clearInterval(this.clapInterval);
        this.clapInterval = null;
      }
    }, 12500);
    this.melodyTimers.push(stopTimer);
  }

  public startCelebrationLoop() {
    this.stopMuseumTrack();
    if (this.danceTimer !== null) return;
    // Soft uplifting arpeggio music loop while guests dance
    const bar = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46];
    let step = 0;
    this.danceTimer = window.setInterval(() => {
      if (this.activeMuseumTheme !== null) return; // pause outdoor loop inside museum!
      const f = bar[step % bar.length];
      this.playTone(f, 0, 0.42, 0.032, 'sine');
      if (step % 4 === 0) this.playClap();
      step++;
    }, 460);
  }

  public startMuseumTrack(themeId: MuseumMusicThemeId, customUrl?: string) {
    if (this.activeMuseumTheme === themeId) return;
    this.stopMuseumTrack();
    this.activeMuseumTheme = themeId;

    if (customUrl && customUrl.trim().length > 0) {
      const el = new Audio(customUrl);
      el.loop = true;
      el.muted = this.muted;
      el.volume = 0.7;
      el.play().catch(() => {});
      this.activeMuseumEl = el;
      return;
    }

    // 6 genuinely distinct looping compositions—one for each floating 3D portrait!
    const patterns: Record<
      MuseumMusicThemeId,
      { notes: number[]; tempoMs: number; type: OscillatorType; gain: number; bass?: number[] }
    > = {
      golden_waltz: {
        // Warm 3/4 waltz in F major
        notes: [349.23, 440.0, 523.25, 659.25, 523.25, 440.0, 392.0, 493.88, 587.33, 523.25, 440.0, 349.23],
        bass: [174.61, 0, 0, 196.0, 0, 0, 146.83, 0, 0, 174.61, 0, 0],
        tempoMs: 420,
        type: 'sine',
        gain: 0.06,
      },
      cafe_lofi: {
        // Mellow jazzy Rhodes-like chords in C major7 / A minor7 / F major7
        notes: [329.63, 392.0, 493.88, 392.0, 293.66, 349.23, 440.0, 349.23, 261.63, 329.63, 392.0, 493.88],
        bass: [130.81, 0, 110.0, 0, 146.83, 0, 174.61, 0, 130.81, 0, 196.0, 0],
        tempoMs: 520,
        type: 'triangle',
        gain: 0.055,
      },
      blossom_carousel: {
        // Playful delicate music-box melody in G major
        notes: [783.99, 659.25, 587.33, 783.99, 880.0, 783.99, 659.25, 587.33, 493.88, 587.33, 659.25, 783.99],
        bass: [196.0, 0, 0, 246.94, 0, 0, 220.0, 0, 0, 196.0, 0, 0],
        tempoMs: 360,
        type: 'sine',
        gain: 0.052,
      },
      midnight_sparkler: {
        // Sparkling uplifting night pluck progression
        notes: [523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1046.5],
        bass: [261.63, 0, 196.0, 0, 220.0, 0, 174.61, 0, 261.63, 0, 196.0, 0],
        tempoMs: 300,
        type: 'triangle',
        gain: 0.048,
      },
      lavender_harp: {
        // Soft dreamy ascending harp arpeggios
        notes: [293.66, 369.99, 440.0, 587.33, 739.99, 587.33, 329.63, 392.0, 493.88, 659.25, 783.99, 493.88],
        bass: [146.83, 0, 0, 0, 0, 0, 164.81, 0, 0, 0, 0, 0],
        tempoMs: 440,
        type: 'sine',
        gain: 0.058,
      },
      lantern_serenade: {
        // Peaceful pentatonic eastern twilight drift
        notes: [392.0, 440.0, 523.25, 659.25, 783.99, 659.25, 523.25, 440.0, 392.0, 329.63, 392.0, 523.25],
        bass: [130.81, 0, 0, 0, 196.0, 0, 0, 0, 164.81, 0, 0, 0],
        tempoMs: 560,
        type: 'sine',
        gain: 0.062,
      },
    };

    const cfg = patterns[themeId];
    let step = 0;
    const tick = () => {
      const idx = step % cfg.notes.length;
      const n = cfg.notes[idx];
      this.playTone(n, 0, (cfg.tempoMs / 1000) * 1.45, cfg.gain, cfg.type);
      const b = cfg.bass ? cfg.bass[idx] : 0;
      if (b > 0) this.playTone(b, 0, (cfg.tempoMs / 1000) * 2.2, cfg.gain * 0.72, 'sine');
      step++;
    };
    tick();
    this.activeMuseumTimer = window.setInterval(tick, cfg.tempoMs);
  }

  public stopMuseumTrack() {
    this.activeMuseumTheme = null;
    if (this.activeMuseumTimer !== null) {
      window.clearInterval(this.activeMuseumTimer);
      this.activeMuseumTimer = null;
    }
    if (this.activeMuseumEl) {
      this.activeMuseumEl.pause();
      this.activeMuseumEl = null;
    }
  }

  public playBlowCandles() {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.55;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.sin((i / bufSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.linearRampToValueAtTime(240, now + dur);
    const gain = ctx.createGain();
    gain.gain.value = 0.14;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public playCakeCut() {
    this.playTone(587.33, 0, 0.24, 0.07, 'triangle');
    this.playTone(880, 0.08, 0.35, 0.08, 'sine');
  }

  public playCheerAndFireworks() {
    if (this.muted) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.playTone(f, i * 0.07, 0.65, 0.075, 'triangle');
    });
    for (let i = 0; i < 8; i++) {
      window.setTimeout(() => this.playClap(), i * 95);
    }
  }

  public playVoiceNote(url: string) {
    if (this.activeVoiceEl) {
      this.activeVoiceEl.pause();
      this.activeVoiceEl = null;
    }
    if (!url || url.trim().length === 0) {
      // Gentle warm chime placeholder when no voice file is configured yet
      this.playTone(440, 0, 0.28, 0.06, 'sine');
      this.playTone(554.37, 0.14, 0.32, 0.06, 'sine');
      this.playTone(659.25, 0.28, 0.45, 0.07, 'sine');
      return;
    }
    const el = new Audio(url);
    el.muted = this.muted;
    el.volume = 0.9;
    el.play().catch(() => {});
    this.activeVoiceEl = el;
  }

  public stopVoiceNote() {
    if (this.activeVoiceEl) {
      this.activeVoiceEl.pause();
      this.activeVoiceEl = null;
    }
  }

  public stopAllMusic() {
    this.melodyTimers.forEach((id) => window.clearTimeout(id));
    this.melodyTimers = [];
    if (this.clapInterval !== null) {
      window.clearInterval(this.clapInterval);
      this.clapInterval = null;
    }
    if (this.danceTimer !== null) {
      window.clearInterval(this.danceTimer);
      this.danceTimer = null;
    }
    if (this.activeSongEl) {
      this.activeSongEl.pause();
      this.activeSongEl = null;
    }
    this.stopMuseumTrack();
    this.stopVoiceNote();
  }
}

export const birthdayAudio = new BirthdayAudioManager();
