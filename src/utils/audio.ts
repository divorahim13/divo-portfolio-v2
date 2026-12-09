class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private padGain: GainNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private noiseBuf: AudioBuffer | null = null;
  private enabled = false;
  private tickPhase = 0;
  private lastGateTickMs = 0;
  private lastRackTickMs = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    } catch {
      return null;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuf && this.noiseBuf.sampleRate === ctx.sampleRate) {
      return this.noiseBuf;
    }
    const len = Math.floor(ctx.sampleRate * 1.5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;
    return buf;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;

    try {
      const now = ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(next ? 0.28 : 0.0, now, 0.08);
      if (next) {
        this.startAmbientPad(ctx);
      } else {
        this.stopAmbientPad(ctx);
      }
    } catch {
      // safe no-op if audio graph fails in restricted runtimes
    }
  }

  private startAmbientPad(ctx: AudioContext): void {
    if (!this.master || this.padOscs.length > 0) return;
    try {
      const now = ctx.currentTime;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      filter.Q.value = 1.4;

      // Subtle 0.08Hz LFO breathing sweep on dark vault drone filter
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.08;
      lfoGain.gain.value = 110;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.001, now);
      padGain.gain.setTargetAtTime(0.11, now, 0.45);
      filter.connect(padGain);
      padGain.connect(this.master);

      const specs: Array<{ type: OscillatorType; hz: number; detune?: number }> = [
        { type: 'sine', hz: 36.71 }, // D1 sub
        { type: 'sine', hz: 73.42, detune: -3 }, // D2
        { type: 'triangle', hz: 110.0, detune: 4 }, // A2 fifth
        { type: 'sine', hz: 147.2, detune: 2 }, // D3 shimmer
      ];

      const oscs: OscillatorNode[] = [lfo];
      for (const sp of specs) {
        const osc = ctx.createOscillator();
        osc.type = sp.type;
        osc.frequency.value = sp.hz;
        if (sp.detune) osc.detune.value = sp.detune;
        osc.connect(filter);
        osc.start(now);
        oscs.push(osc);
      }
      lfo.start(now);

      this.padGain = padGain;
      this.padOscs = oscs;
    } catch {
      // ignore
    }
  }

  private stopAmbientPad(ctx?: AudioContext): void {
    const oscs = this.padOscs;
    const gain = this.padGain;
    this.padOscs = [];
    this.padGain = null;
    if (oscs.length === 0) return;

    const now = ctx?.currentTime ?? 0;
    try {
      if (gain && ctx) {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0.0001, now, 0.05);
      }
      const stopAt = ctx ? now + 0.16 : 0;
      for (const osc of oscs) {
        try {
          if (ctx) osc.stop(stopAt);
          else osc.stop();
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }
  }

  public playGateSweepTick(wedgeIdx: number): void {
    if (!this.enabled) return;
    const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (perfNow - this.lastGateTickMs < 55) return;
    this.lastGateTickMs = perfNow;

    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const now = ctx.currentTime;
      const freq = 880 + (wedgeIdx % 12) * 36;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.026);

      g.gain.setValueAtTime(0.065, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.032);
    } catch {
      // ignore
    }
  }

  public playGatePortalTransition(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;

    try {
      const now = ctx.currentTime;

      // Stage 1 (0ms): Filtered cyber air-rush warp sweep + charge tone
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.8;
      bp.frequency.setValueAtTime(180, now);
      bp.frequency.exponentialRampToValueAtTime(1450, now + 0.55);
      bp.frequency.exponentialRampToValueAtTime(320, now + 1.05);

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.16, now + 0.24);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.master);
      noise.start(now);
      noise.stop(now + 1.1);

      const charge = ctx.createOscillator();
      const cg = ctx.createGain();
      charge.type = 'sine';
      charge.frequency.setValueAtTime(150, now);
      charge.frequency.exponentialRampToValueAtTime(520, now + 0.34);
      cg.gain.setValueAtTime(0.001, now);
      cg.gain.linearRampToValueAtTime(0.14, now + 0.09);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      charge.connect(cg);
      cg.connect(this.master);
      charge.start(now);
      charge.stop(now + 0.45);

      // Stage 2 (280ms): Deep vault sub-bass drop + 5-note D major chevron crystalline flock arpeggio
      const t2 = now + 0.28;
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(118, t2);
      sub.frequency.exponentialRampToValueAtTime(38, t2 + 0.48);
      sg.gain.setValueAtTime(0.001, t2);
      sg.gain.linearRampToValueAtTime(0.28, t2 + 0.025);
      sg.gain.exponentialRampToValueAtTime(0.001, t2 + 0.55);
      sub.connect(sg);
      sg.connect(this.master);
      sub.start(t2);
      sub.stop(t2 + 0.58);

      const arpNotes = [293.66, 440.0, 587.33, 739.99, 880.0]; // D4, A4, D5, F#5, A5
      arpNotes.forEach((hz, i) => {
        const nt = t2 + i * 0.075;
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(hz, nt);
        og.gain.setValueAtTime(0.001, nt);
        og.gain.linearRampToValueAtTime(0.085, nt + 0.02);
        og.gain.exponentialRampToValueAtTime(0.001, nt + 0.42);
        osc.connect(og);
        og.connect(this.master!);
        osc.start(nt);
        osc.stop(nt + 0.45);
      });

      // Stage 3 (760ms): Mechanical gantry lock thump + harmonic Station 0 arrival ping
      const t3 = now + 0.76;
      const lock = ctx.createOscillator();
      const lg = ctx.createGain();
      lock.type = 'triangle';
      lock.frequency.setValueAtTime(160, t3);
      lock.frequency.exponentialRampToValueAtTime(64, t3 + 0.09);
      lg.gain.setValueAtTime(0.16, t3);
      lg.gain.exponentialRampToValueAtTime(0.001, t3 + 0.12);
      lock.connect(lg);
      lg.connect(this.master);
      lock.start(t3);
      lock.stop(t3 + 0.14);

      const ping = ctx.createOscillator();
      const pg = ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(587.33, t3 + 0.02);
      pg.gain.setValueAtTime(0.07, t3 + 0.02);
      pg.gain.exponentialRampToValueAtTime(0.001, t3 + 0.36);
      ping.connect(pg);
      pg.connect(this.master);
      ping.start(t3 + 0.02);
      ping.stop(t3 + 0.38);
    } catch {
      // ignore
    }
  }

  public playTuneIn(): void {
    this.playGatePortalTransition();
  }

  public playRackSlide(isTop: boolean): void {
    if (!this.enabled) return;
    const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (perfNow - this.lastRackTickMs < 75) return;
    this.lastRackTickMs = perfNow;

    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const now = ctx.currentTime;
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isTop ? 1600 : 1200, now);
      bp.Q.value = 3.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.038, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.master);
      noise.start(now);
      noise.stop(now + 0.07);

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const baseHz = isTop ? 880 : 740;
      osc.frequency.setValueAtTime(baseHz, now);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 1.15, now + 0.032);
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // ignore
    }
  }

  public playStationDolly(idx: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const now = ctx.currentTime;
      const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25];
      const hz = scale[Math.abs(idx) % scale.length];

      const rail = ctx.createOscillator();
      const rg = ctx.createGain();
      rail.type = 'sine';
      rail.frequency.setValueAtTime(92, now);
      rail.frequency.exponentialRampToValueAtTime(54, now + 0.08);
      rg.gain.setValueAtTime(0.11, now);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      rail.connect(rg);
      rg.connect(this.master);
      rail.start(now);
      rail.stop(now + 0.1);

      const chime = ctx.createOscillator();
      const cg = ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(hz, now + 0.015);
      cg.gain.setValueAtTime(0.075, now + 0.015);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      chime.connect(cg);
      cg.connect(this.master);
      chime.start(now + 0.015);
      chime.stop(now + 0.26);
    } catch {
      // ignore
    }
  }

  public playWorkMorph(idx: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const now = ctx.currentTime;
      const base = 520 + (idx % 6) * 55;
      [base, base * 1.5].forEach((hz, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(hz, now + i * 0.032);
        g.gain.setValueAtTime(0.055, now + i * 0.032);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11 + i * 0.032);
        osc.connect(g);
        g.connect(this.master!);
        osc.start(now + i * 0.032);
        osc.stop(now + 0.13 + i * 0.032);
      });
    } catch {
      // ignore
    }
  }

  public playWorkToAboutPeel(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const now = ctx.currentTime;

      // Swirling air-shimmer sweep for murmuration peel
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 2.4;
      bp.frequency.setValueAtTime(240, now);
      bp.frequency.exponentialRampToValueAtTime(1280, now + 0.36);
      bp.frequency.exponentialRampToValueAtTime(360, now + 0.72);

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.095, now + 0.16);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.74);

      noise.connect(bp);
      bp.connect(ng);
      ng.connect(this.master);
      noise.start(now);
      noise.stop(now + 0.78);

      // Soft elastic tension thump for orb V-notch impact
      const thump = ctx.createOscillator();
      const tg = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(132, now + 0.26);
      thump.frequency.exponentialRampToValueAtTime(52, now + 0.48);
      tg.gain.setValueAtTime(0.001, now + 0.26);
      tg.gain.linearRampToValueAtTime(0.14, now + 0.29);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
      thump.connect(tg);
      tg.connect(this.master);
      thump.start(now + 0.26);
      thump.stop(now + 0.56);
    } catch {
      // ignore
    }
  }

  public playAboutNode(idx: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const now = ctx.currentTime;
      const scale = [659.25, 739.99, 880, 987.77, 1174.66, 1318.51];
      const hz = scale[Math.abs(idx) % scale.length];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, now);
      g.gain.setValueAtTime(0.068, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.28);
    } catch {
      // ignore
    }
  }

  public playModeSwitch(mode: 'featured' | 'full'): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const now = ctx.currentTime;
      const notes = mode === 'full' ? [392.0, 587.33, 783.99] : [587.33, 392.0, 220.0];
      notes.forEach((hz, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(hz, now + i * 0.045);
        g.gain.setValueAtTime(0.065, now + i * 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16 + i * 0.045);
        osc.connect(g);
        g.connect(this.master!);
        osc.start(now + i * 0.045);
        osc.stop(now + 0.18 + i * 0.045);
      });
    } catch {
      // ignore
    }
  }

  public playTick(freq = 640): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.065, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // ignore
    }
  }

  public playOpen(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const now = ctx.currentTime;
      [330, 495, 660].forEach((hz, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(hz, now + i * 0.045);
        g.gain.setValueAtTime(0.075, now + i * 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.25 + i * 0.045);
        osc.connect(g);
        g.connect(this.master!);
        osc.start(now + i * 0.045);
        osc.stop(now + 0.3 + i * 0.045);
      });
    } catch {
      // ignore
    }
  }

  public playClose(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const now = ctx.currentTime;
      [495, 330].forEach((hz, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(hz, now + i * 0.04);
        g.gain.setValueAtTime(0.06, now + i * 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16 + i * 0.04);
        osc.connect(g);
        g.connect(this.master!);
        osc.start(now + i * 0.04);
        osc.stop(now + 0.19 + i * 0.04);
      });
    } catch {
      // ignore
    }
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
