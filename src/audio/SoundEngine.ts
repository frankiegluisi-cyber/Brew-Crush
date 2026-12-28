import type { AudioSettings } from '../types/game';

interface MusicTrack {
  id: number;
  name: string;
  bpm: number;
  chords: number[][];
  bass: number[];
  melody: Array<number | null>;
  swing: number;
}

/**
 * 3 Cycling Lo-Fi Coffeehouse Music Tracks synthesized procedurally via Web Audio API.
 * Track 1 -> Track 2 -> Track 3 -> repeat automatically on each new level start.
 */
const TRACKS: MusicTrack[] = [
  {
    id: 0,
    name: 'Morning Pour-Over',
    bpm: 84,
    // Fmaj7 -> Dm7 -> Gm7 -> C9
    chords: [
      [349.23, 440.0, 523.25, 659.25],
      [293.66, 349.23, 440.0, 523.25],
      [392.0, 466.16, 587.33, 698.46],
      [261.63, 329.63, 466.16, 587.33],
    ],
    bass: [174.61, 146.83, 196.0, 130.81],
    melody: [
      659.25, null, 587.33, 523.25,
      440.0, null, 523.25, null,
      587.33, null, 698.46, 659.25,
      523.25, null, 440.0, null,
    ],
    swing: 0.03,
  },
  {
    id: 1,
    name: 'Rainy Window Jazz',
    bpm: 76,
    // Ebmaj7 -> Cm7 -> Fm7 -> Bb13
    chords: [
      [311.13, 392.0, 466.16, 587.33],
      [261.63, 311.13, 392.0, 466.16],
      [349.23, 415.3, 523.25, 622.25],
      [233.08, 349.23, 415.3, 523.25],
    ],
    bass: [155.56, 130.81, 174.61, 116.54],
    melody: [
      587.33, null, 523.25, null,
      466.16, 392.0, null, 466.16,
      523.25, null, 622.25, 587.33,
      466.16, null, 392.0, null,
    ],
    swing: 0.045,
  },
  {
    id: 2,
    name: 'Golden Roastery Groove',
    bpm: 92,
    // Cmaj9 -> Am7 -> Fmaj7 -> G13
    chords: [
      [261.63, 329.63, 392.0, 493.88, 587.33],
      [220.0, 261.63, 329.63, 392.0],
      [349.23, 440.0, 523.25, 659.25],
      [392.0, 493.88, 659.25, 698.46],
    ],
    bass: [130.81, 110.0, 174.61, 196.0],
    melody: [
      523.25, 659.25, null, 587.33,
      523.25, null, 440.0, 392.0,
      440.0, 523.25, null, 659.25,
      587.33, null, 493.88, null,
    ],
    swing: 0.025,
  },
];

// Pentatonic cascade scale: C5 -> D5 -> E5 -> G5 -> A5 -> C6 -> D6 -> E6
const CASCADE_PENTATONIC = [
  523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51,
];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private settings: AudioSettings;
  private trackIndex = 0;
  private isPlayingMusic = false;
  private schedulerId: number | null = null;
  private stepIndex = 0;
  private nextNoteTime = 0;

  constructor(initialSettings?: Partial<AudioSettings>) {
    this.settings = {
      musicMuted: initialSettings?.musicMuted ?? false,
      sfxMuted: initialSettings?.sfxMuted ?? false,
      musicVolume: initialSettings?.musicVolume ?? 0.55,
      sfxVolume: initialSettings?.sfxVolume ?? 0.78,
    };
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public getCurrentTrackName(): string {
    return TRACKS[this.trackIndex].name;
  }

  public getCurrentTrackNumber(): number {
    return this.trackIndex + 1;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      // Gentle master low-pass warmth on music bus
      const musicFilter = this.ctx.createBiquadFilter();
      musicFilter.type = 'lowpass';
      musicFilter.frequency.value = 3400;

      this.musicGain.connect(musicFilter);
      musicFilter.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);

      this.applyGainLevels();
      this.createNoiseBuffer();
    }
    return this.ctx;
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const length = this.ctx.sampleRate * 1.2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private applyGainLevels(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.musicGain) {
      const target = this.settings.musicMuted ? 0 : this.settings.musicVolume * 0.34;
      this.musicGain.gain.setTargetAtTime(target, now, 0.04);
    }
    if (this.sfxGain) {
      const target = this.settings.sfxMuted ? 0 : this.settings.sfxVolume * 0.72;
      this.sfxGain.gain.setTargetAtTime(target, now, 0.02);
    }
  }

  /** Must be called on first user pointer/key gesture to unlock Web Audio autoplay */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (!this.isPlayingMusic) {
      this.startMusicLoop();
    }
  }

  public updateSettings(partial: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...partial };
    this.applyGainLevels();
  }

  /** Cycles Track 1 -> 2 -> 3 -> 1 automatically when starting a new level */
  public cycleTrackForNewLevel(): string {
    this.trackIndex = (this.trackIndex + 1) % TRACKS.length;
    this.stepIndex = 0;
    if (this.ctx) {
      this.nextNoteTime = this.ctx.currentTime + 0.06;
    }
    if (!this.isPlayingMusic && this.ctx && this.ctx.state === 'running') {
      this.startMusicLoop();
    }
    return this.getCurrentTrackName();
  }

  public setTrackByIndex(index: number): string {
    this.trackIndex = ((index % TRACKS.length) + TRACKS.length) % TRACKS.length;
    this.stepIndex = 0;
    if (this.ctx) {
      this.nextNoteTime = this.ctx.currentTime + 0.06;
    }
    return this.getCurrentTrackName();
  }

  private startMusicLoop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.schedulerId !== null) return;

    this.isPlayingMusic = true;
    this.nextNoteTime = ctx.currentTime + 0.08;

    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const track = TRACKS[this.trackIndex];
      const stepDur = 60 / track.bpm / 2; // eighth-note grid (16 steps = 2 bars of 4/4, 4 chords)

      while (this.nextNoteTime < this.ctx.currentTime + 0.18) {
        const swingOffset = this.stepIndex % 2 === 1 ? track.swing : 0;
        this.scheduleMusicStep(this.stepIndex, this.nextNoteTime + swingOffset, stepDur, track);
        this.nextNoteTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % 16;
      }
    }, 60);
  }

  private scheduleMusicStep(
    step: number,
    time: number,
    stepDur: number,
    track: MusicTrack
  ): void {
    if (!this.ctx || !this.musicGain || this.settings.musicMuted) return;

    const chordIdx = Math.floor(step / 4) % track.chords.length;

    // 1. Warm Rhodes chord pad on beat 1 of each 4-step bar & gentle ghost syncopation on step+2
    if (step % 4 === 0) {
      const chord = track.chords[chordIdx];
      chord.forEach((freq, idx) => {
        this.triggerRhodesTone(freq, time + idx * 0.014, stepDur * 3.8, 0.14 / chord.length);
      });
      // Soft walking bass
      this.triggerWarmBass(track.bass[chordIdx], time, stepDur * 3.4, 0.16);
    } else if (step % 4 === 2) {
      // Soft walking pickup bass
      const bassFreq = track.bass[chordIdx] * 1.122; // major 2nd / warm groove step
      this.triggerWarmBass(bassFreq, time, stepDur * 1.2, 0.09);
    }

    // 2. Lo-fi Rhodes / kalimba melody note
    const melFreq = track.melody[step];
    if (melFreq) {
      this.triggerRhodesTone(melFreq, time, stepDur * 1.65, 0.085);
    }

    // 3. Soft coffeehouse brush percussion
    if (step % 4 === 0) {
      this.triggerSoftKick(time, 0.13);
    }
    if (step % 4 === 2) {
      this.triggerBrushSnare(time, 0.045);
    }
    if (step % 2 === 1) {
      this.triggerHiHatTick(time, 0.022);
    }
  }

  private triggerRhodesTone(freq: number, start: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, start);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, start);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, start + Math.min(dur, 0.35));

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.musicGain);

    osc.start(start);
    overtone.start(start);
    osc.stop(start + dur + 0.03);
    overtone.stop(start + dur + 0.03);
  }

  private triggerWarmBass(freq: number, start: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private triggerSoftKick(start: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, start);
    osc.frequency.exponentialRampToValueAtTime(46, start + 0.12);

    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(start);
    osc.stop(start + 0.16);
  }

  private triggerBrushSnare(start: number, vol: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1900;
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(start);
    src.stop(start + 0.12);
  }

  private triggerHiHatTick(start: number, vol: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6200;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.045);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(start);
    src.stop(start + 0.055);
  }

  // ==================== SFX LIBRARY ====================

  private canPlaySfx(): boolean {
    if (this.settings.sfxMuted) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    return true;
  }

  /** Crisp bubbly pop with rising pentatonic cascade pitch (C5 -> D5 -> E5 -> G5 -> A5 -> C6...) */
  public playMatchPop(comboStep = 1): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const idx = Math.min(Math.max(0, comboStep - 1), CASCADE_PENTATONIC.length - 1);
    const baseFreq = CASCADE_PENTATONIC[idx];

    // Primary bubbly pop tone
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 0.78, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.065);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.23);

    // Sparkling harmonic fifth chime on combos >= 2
    const harmonic = this.ctx.createOscillator();
    const hGain = this.ctx.createGain();
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(baseFreq * 1.5, now + 0.03);
    hGain.gain.setValueAtTime(0.001, now + 0.03);
    hGain.gain.linearRampToValueAtTime(comboStep >= 2 ? 0.18 : 0.09, now + 0.045);
    hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    harmonic.connect(hGain);
    hGain.connect(this.sfxGain);
    harmonic.start(now + 0.03);
    harmonic.stop(now + 0.26);
  }

  /** Fizzy steam-wand whoosh + bright sweep for Espresso Line Blaster */
  public playLineBlaster(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(4600, now + 0.16);
      filter.frequency.exponentialRampToValueAtTime(1400, now + 0.34);
      filter.Q.value = 1.6;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.36, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.37);
    }

    const sweep = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(340, now);
    sweep.frequency.exponentialRampToValueAtTime(1240, now + 0.22);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;

    sGain.gain.setValueAtTime(0.001, now);
    sGain.gain.linearRampToValueAtTime(0.14, now + 0.02);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    sweep.connect(lp);
    lp.connect(sGain);
    sGain.connect(this.sfxGain);
    sweep.start(now);
    sweep.stop(now + 0.28);
  }

  /** Deep warm bass pop + creamy burst for Whipped Cream Bomb */
  public playBombBlast(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.32);

    gain.gain.setValueAtTime(0.48, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.38);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, now);
      lp.frequency.exponentialRampToValueAtTime(240, now + 0.28);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.28, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      src.connect(lp);
      lp.connect(nGain);
      nGain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.32);
    }
  }

  /** Shimmering iridescent arpeggio for Golden Roast Bean */
  public playGoldenBean(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];

    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  /** Crystalline ice shatter chime when melting Frosted Ice Cubes */
  public playIceMelt(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [1760, 2349.3, 2793.8].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.028;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  /** Soft ceramic/wood tap on tile swap */
  public playSwap(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(510, now + 0.06);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /** Soft ceramic cup double-clink for invalid swap or frozen tile tap */
  public playInvalidSwap(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [250, 195].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.085;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  /** Swirl chime when reshuffling a deadlocked board */
  public playShuffle(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  /** Celebratory upbeat victory fanfare */
  public playWinFanfare(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const melody = [
      { f: 523.25, t: 0, d: 0.14 },
      { f: 659.25, t: 0.11, d: 0.14 },
      { f: 783.99, t: 0.22, d: 0.16 },
      { f: 1046.5, t: 0.36, d: 0.52 },
      { f: 783.99, t: 0.36, d: 0.45 },
      { f: 659.25, t: 0.36, d: 0.45 },
    ];
    melody.forEach((n) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      gain.gain.setValueAtTime(0.001, now + n.t);
      gain.gain.linearRampToValueAtTime(0.22, now + n.t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.04);
    });
  }

  /** Gentle descending coffeehouse chime for Out of Moves */
  public playLoseChime(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [493.88, 440.0, 392.0, 329.63].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.15;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  /** Boutique café chime when unlocking a Decorator item */
  public playDecorPurchase(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [659.25, 880.0, 1318.51].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.07;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  /** Warm café service bell + golden sparkle chime when a customer tip order is fulfilled */
  public playCustomerTip(bonusMove = false): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const notes = bonusMove
      ? [783.99, 987.77, 1174.66, 1567.98]
      : [783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  /** Warm wooden click for equipping decor or pressing UI buttons */
  public playDecorEquip(): void {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.07);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public dispose(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.isPlayingMusic = false;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
