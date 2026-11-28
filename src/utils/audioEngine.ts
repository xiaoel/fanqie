import { SoundMix } from '../types';

/**
 * Pure Web Audio API procedural soundscape synthesizer.
 * - 100% offline, zero external MP3 dependencies, zero loop-seam clicks (AC-10).
 * - Strict Library Silent Mode enforcement (AC-09): immediately mutes master gain to 0
 *   and suspends AudioContext; never emits chimes or triggers vibration when silent is enabled.
 */
class NightTrainAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private railsGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private fireGain: GainNode | null = null;

  private isRunning = false;
  private librarySilent = false;
  private mix: SoundMix = { rails: 0.45, rain: 0.25, fireplace: 0.15 };
  private railTimer: number | null = null;
  private crackleTimer: number | null = null;
  private initialized = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (!this.initialized && this.ctx) {
      this.buildGraph(this.ctx);
      this.initialized = true;
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'brown' | 'pink', durationSec = 4): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * durationSec;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const output = buffer.getChannelData(ch);
      if (type === 'brown') {
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 3.1;
        }
      } else {
        // Voss-McCartney inspired pink noise
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
          b6 = white * 0.115926;
        }
      }

      // Crossfade last 0.25s with first 0.25s for mathematically seamless wrap
      const fadeSamples = Math.floor(sampleRate * 0.25);
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        const tailIdx = length - fadeSamples + i;
        output[tailIdx] = output[tailIdx] * (1 - t) + output[i] * t;
      }
    }
    return buffer;
  }

  private buildGraph(ctx: AudioContext): void {
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.masterGain = master;

    const brownBuf = this.createNoiseBuffer(ctx, 'brown', 5);
    const pinkBuf = this.createNoiseBuffer(ctx, 'pink', 5);

    // 1. Train Rails Bed (warm low-pass brown noise)
    const railSrc = ctx.createBufferSource();
    railSrc.buffer = brownBuf;
    railSrc.loop = true;

    const railFilter = ctx.createBiquadFilter();
    railFilter.type = 'lowpass';
    railFilter.frequency.value = 185;
    railFilter.Q.value = 0.8;

    const railGain = ctx.createGain();
    railGain.gain.value = 0;
    railSrc.connect(railFilter);
    railFilter.connect(railGain);
    railGain.connect(master);
    railSrc.start();
    this.railsGain = railGain;

    // 2. Rain on Cabin Glass (softly filtered stereo pink noise)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = pinkBuf;
    rainSrc.loop = true;

    const rainHighpass = ctx.createBiquadFilter();
    rainHighpass.type = 'highpass';
    rainHighpass.frequency.value = 480;

    const rainLowpass = ctx.createBiquadFilter();
    rainLowpass.type = 'lowpass';
    rainLowpass.frequency.value = 3200;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainHighpass);
    rainHighpass.connect(rainLowpass);
    rainLowpass.connect(rainGain);
    rainGain.connect(master);
    rainSrc.start();
    this.rainGain = rainGain;

    // 3. Cozy Fireplace Hearth (deep rumble + organic crackles)
    const fireSrc = ctx.createBufferSource();
    fireSrc.buffer = brownBuf;
    fireSrc.loop = true;

    const fireFilter = ctx.createBiquadFilter();
    fireFilter.type = 'bandpass';
    fireFilter.frequency.value = 115;
    fireFilter.Q.value = 0.7;

    const fireGain = ctx.createGain();
    fireGain.gain.value = 0;
    fireSrc.connect(fireFilter);
    fireFilter.connect(fireGain);
    fireGain.connect(master);
    fireSrc.start();
    this.fireGain = fireGain;
  }

  private triggerRailCadence(): void {
    if (!this.isRunning || this.librarySilent || !this.ctx || !this.railsGain) return;
    if (this.mix.rails <= 0.02 || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    // Gentle rhythmic "da-dum" rail-joint thud (low resonant sine pulse)
    const pulses = [0, 0.24];
    pulses.forEach((offset, idx) => {
      if (!this.ctx || !this.railsGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 58 : 49, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.14);

      const amp = (idx === 0 ? 0.14 : 0.1) * this.mix.rails;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(amp, now + offset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.17);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.19);
    });
  }

  private triggerFireplaceCrackle(): void {
    if (!this.isRunning || this.librarySilent || !this.ctx || !this.masterGain) return;
    if (this.mix.fireplace <= 0.05 || this.ctx.state !== 'running') return;
    if (Math.random() > 0.55) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(900 + Math.random() * 1900, now);
    filter.type = 'bandpass';
    filter.frequency.value = 1600;
    filter.Q.value = 2.2;

    const amp = (0.015 + Math.random() * 0.025) * this.mix.fireplace;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  private applyGains(): void {
    if (!this.ctx || !this.masterGain || !this.railsGain || !this.rainGain || !this.fireGain) return;
    const now = this.ctx.currentTime;
    const masterTarget = this.isRunning && !this.librarySilent ? 0.85 : 0;

    this.masterGain.gain.setTargetAtTime(masterTarget, now, 0.18);
    this.railsGain.gain.setTargetAtTime(this.mix.rails * 0.42, now, 0.15);
    this.rainGain.gain.setTargetAtTime(this.mix.rain * 0.32, now, 0.15);
    this.fireGain.gain.setTargetAtTime(this.mix.fireplace * 0.45, now, 0.15);
  }

  public start(mix: SoundMix, librarySilent: boolean): void {
    this.mix = { ...mix };
    this.librarySilent = librarySilent;
    this.isRunning = true;

    if (librarySilent) {
      this.enforceSilent();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.applyGains();

    if (this.railTimer === null) {
      this.railTimer = window.setInterval(() => this.triggerRailCadence(), 1450);
    }
    if (this.crackleTimer === null) {
      this.crackleTimer = window.setInterval(() => this.triggerFireplaceCrackle(), 420);
    }
  }

  public update(mix: SoundMix, librarySilent: boolean): void {
    this.mix = { ...mix };
    this.librarySilent = librarySilent;

    if (librarySilent) {
      this.enforceSilent();
      return;
    }

    if (this.isRunning) {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (this.railTimer === null) {
        this.railTimer = window.setInterval(() => this.triggerRailCadence(), 1450);
      }
      if (this.crackleTimer === null) {
        this.crackleTimer = window.setInterval(() => this.triggerFireplaceCrackle(), 420);
      }
      this.applyGains();
    }
  }

  public stop(): void {
    this.isRunning = false;
    this.clearTimers();
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    }
  }

  public enforceSilent(): void {
    this.librarySilent = true;
    this.clearTimers();
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    }
  }

  /**
   * Soft brass bell arrival tone — STRICTLY disabled when librarySilent is true (AC-09).
   */
  public playGentleArrivalBell(): void {
    if (this.librarySilent) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25]; // C5 -> E5 warm station chime
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.22);
      gain.gain.setValueAtTime(0.0001, now + i * 0.22);
      gain.gain.linearRampToValueAtTime(0.09, now + i * 0.22 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.22 + 1.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.22);
      osc.stop(now + i * 0.22 + 1.2);
    });
  }

  private clearTimers(): void {
    if (this.railTimer !== null) {
      window.clearInterval(this.railTimer);
      this.railTimer = null;
    }
    if (this.crackleTimer !== null) {
      window.clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
  }
}

export const audioEngine = new NightTrainAudioEngine();
