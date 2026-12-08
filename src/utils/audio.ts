class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private padOsc1: OscillatorNode | null = null;
  private padOsc2: OscillatorNode | null = null;
  private enabled = false;
  private tickPhase = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;

    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(next ? 0.22 : 0.0, now, 0.08);

    if (next) {
      this.startAmbientPad(ctx);
    } else {
      this.stopAmbientPad();
    }
  }

  private startAmbientPad(ctx: AudioContext): void {
    if (!this.master || this.padOsc1) return;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;

    const gain = ctx.createGain();
    gain.gain.value = 0.09;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 73.42; // D2

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 110.0; // A2

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    osc1.start();
    osc2.start();
    this.padOsc1 = osc1;
    this.padOsc2 = osc2;
  }

  private stopAmbientPad(): void {
    try {
      this.padOsc1?.stop();
      this.padOsc2?.stop();
    } catch {
      // ignore if already stopped
    }
    this.padOsc1 = null;
    this.padOsc2 = null;
  }

  public playTuneIn(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.32);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  public playTick(freq = 640): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playOpen(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    [330, 495].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, now + i * 0.05);
      g.gain.setValueAtTime(0.08, now + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25 + i * 0.05);
      osc.connect(g);
      g.connect(this.master!);
      osc.start(now + i * 0.05);
      osc.stop(now + 0.3 + i * 0.05);
    });
  }

  public getWaveLevels(bars: number): number[] {
    this.tickPhase += 0.14;
    const levels: number[] = [];
    for (let i = 0; i < bars; i++) {
      if (!this.enabled) {
        levels.push(0.22);
      } else {
        const wave = 0.45 + 0.45 * Math.sin(this.tickPhase + i * 0.9) * Math.cos(this.tickPhase * 0.6 - i * 0.4);
        levels.push(Math.max(0.18, Math.min(1, wave)));
      }
    }
    return levels;
  }
}

export const soundEngine = new SoundEngine();
