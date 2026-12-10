/**
 * Procedural Web Audio sound engine for divo-portfolio-v2.
 *
 * Sound-design reference: skhiladze.com `assets/app.js` (verified 2026-12-10):
 *  - master chain = gain -> DynamicsCompressor(-10dB, knee 6, ratio 4) -> destination
 *  - procedural convolver reverb (exponentially decaying noise IR) as SFX send bus
 *  - ambient bed = brown-noise rumble (lowpass 240Hz) + white-noise air (bandpass ~600Hz)
 *    + sawtooth 55Hz drone (lowpass 220Hz) + triangle shimmer
 *  - SFX palette = bandpassed noise bursts, oscillator blips with exponential pitch
 *    slides, inharmonic metal partial stacks (f / 2.76f / 5.4f), 95->38Hz mechanical thumps
 *  - tonal center: A minor pentatonic (MIDI 57,60,64,69,72,76,81 = A3 C4 E4 A4 C5 E5 A5)
 */

const PENTA = [57, 60, 64, 69, 72, 76, 81];
const midiHz = (n: number): number => 440 * Math.pow(2, (n - 69) / 12);

interface Voice {
  in: GainNode;
  dry: GainNode;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private comp: DynamicsCompressorNode | null = null;
  private reverb: ConvolverNode | null = null;
  private revGain: GainNode | null = null;
  private bedSources: AudioScheduledSourceNode[] = [];
  private bedGains: GainNode[] = [];
  private chordTimer: number | null = null;
  private motifTimer: number | null = null;
  private nextChordAt = 0;
  private chordIdx = 0;
  private motifIdx = 2;
  private padLpRef: BiquadFilterNode | null = null;
  private padBusRef: GainNode | null = null;
  private subRef: OscillatorNode | null = null;
  private padNodes: { src: AudioScheduledSourceNode; end: number }[] = [];
  private noiseBuf: AudioBuffer | null = null;
  private brownBuf: AudioBuffer | null = null;
  private enabled = false;
  private airBpRef: BiquadFilterNode | null = null;
  private sawLpRef: BiquadFilterNode | null = null;
  private tickPhase = 0;
  private lastGateTickMs = 0;
  private lastRackTickMs = 0;
  private lastDetentMs = 0;
  private onRunningCallbacks: Array<() => void> = [];
  private gateBootPlayed = false;
  private pendingGateSweep = false;

  public resetGateBoot(): void {
    this.gateBootPlayed = false;
    this.pendingGateSweep = false;
  }

  public isContextSuspended(): boolean {
    return !this.ctx || this.ctx.state !== 'running';
  }

  public onAudioRunning(cb: () => void): () => void {
    this.onRunningCallbacks.push(cb);
    if (this.ctx && this.ctx.state === 'running') {
      cb();
    }
    return () => {
      this.onRunningCallbacks = this.onRunningCallbacks.filter((fn) => fn !== cb);
    };
  }

  private handleContextRunning(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (this.master) {
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.enabled ? 0.48 : 0.0, now, 0.018);
    }
    if (this.enabled) {
      // Clear any stale nodes scheduled while suspended (currentTime === 0) and start clean
      if (this.nextChordAt <= now + 0.01) {
        this.nextChordAt = now + 0.06;
        this.spawnChord(this.nextChordAt, SoundEngine.CHORDS[this.chordIdx % SoundEngine.CHORDS.length]);
        this.nextChordAt += SoundEngine.CHORD_DUR;
        this.chordIdx += 1;
      }
      if (this.bedSources.length === 0) {
        this.startAmbientBed(ctx);
      }
      if (this.pendingGateSweep && !this.gateBootPlayed) {
        this.pendingGateSweep = false;
        this.playGateIntroSweep();
      }
    }
    for (const cb of this.onRunningCallbacks) {
      try {
        cb();
      } catch {
        // ignore
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        // Master chain: gain -> compressor -> destination (reference: skhiladze app.js)
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.0;
        this.comp = this.ctx.createDynamicsCompressor();
        this.comp.threshold.value = -10;
        this.comp.knee.value = 6;
        this.comp.ratio.value = 4;
        this.comp.attack.value = 0.003;
        this.comp.release.value = 0.25;
        this.master.connect(this.comp);
        this.comp.connect(this.ctx.destination);

        // Procedural convolver reverb: 2.6s stereo IR of decaying filtered noise
        this.reverb = this.ctx.createConvolver();
        this.reverb.buffer = this.buildImpulseResponse(this.ctx, 2.6);
        this.revGain = this.ctx.createGain();
        this.revGain.gain.value = 0.34;
        this.reverb.connect(this.revGain);
        this.revGain.connect(this.master);

        this.ctx.onstatechange = () => {
          if (this.ctx?.state === 'running') {
            this.handleContextRunning();
          }
        };
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().then(() => {
          if (this.ctx?.state === 'running') {
            this.handleContextRunning();
          }
        });
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private buildImpulseResponse(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const p = i / len;
        // low-passed white noise with exponential decay tail (vault space feel)
        last += (0.62 - 0.5 * p) * (Math.random() * 2 - 1 - last);
        data[i] = last * Math.pow(1 - p, 2.4) * Math.min(1, i / (ctx.sampleRate * 0.008));
      }
    }
    return buf;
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

  private getBrownBuffer(ctx: AudioContext): AudioBuffer {
    if (this.brownBuf && this.brownBuf.sampleRate === ctx.sampleRate) {
      return this.brownBuf;
    }
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last += 0.06 * (Math.random() * 2 - 1);
      ch[i] = last * 3.2;
    }
    this.brownBuf = buf;
    return buf;
  }

  /** Per-sound voice bus: in -> lowpass -> dry (panned) + send (reverb). */
  private makeVoice(ctx: AudioContext, pan = 0, sendAmt = 0.3): Voice | null {
    if (!this.master || !this.reverb) return null;
    try {
      const input = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 12000;
      const dry = ctx.createGain();
      dry.gain.value = 0.85;
      const send = ctx.createGain();
      send.gain.value = sendAmt;
      input.connect(lp);
      lp.connect(dry);
      lp.connect(send);
      if (typeof ctx.createStereoPanner === 'function' && pan !== 0) {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, pan));
        dry.connect(panner);
        panner.connect(this.master);
      } else {
        dry.connect(this.master);
      }
      send.connect(this.reverb);
      return { in: input, dry };
    } catch {
      return null;
    }
  }

  private env(g: GainNode, t: number, attack: number, peak: number, hold: number, release: number): void {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    if (hold > 0) g.gain.setValueAtTime(Math.max(0.0002, peak), t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  }

  private noiseBurst(
    v: Voice,
    ctx: AudioContext,
    t: number,
    freq: number,
    q: number,
    gain: number,
    dur: number
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq;
    bp.Q.value = q;
    const g = ctx.createGain();
    src.connect(bp);
    bp.connect(g);
    g.connect(v.in);
    this.env(g, t, 0.0015, gain, 0, dur);
    src.start(t, Math.random() * 1.2);
    src.stop(t + dur + 0.06);
  }

  private blip(
    v: Voice,
    ctx: AudioContext,
    t: number,
    type: OscillatorType,
    f0: number,
    f1: number,
    gain: number,
    dur: number,
    slide = 0.04
  ): void {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + slide + dur * 0.4);
    const g = ctx.createGain();
    osc.connect(g);
    g.connect(v.in);
    this.env(g, t, 0.003, gain, 0, dur);
    osc.start(t);
    osc.stop(t + slide + dur + 0.06);
  }

  /** Inharmonic metal partial stack (f / 2.76f / 5.4f) — tuned-rod / dial strike. */
  private metalStrike(v: Voice, ctx: AudioContext, t: number, hz: number, gain: number, decay: number): void {
    const partials: Array<[number, number]> = [
      [1, 1],
      [2.76, 0.3],
      [5.4, 0.1],
    ];
    for (const [mult, amp] of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz * mult, t);
      const g = ctx.createGain();
      osc.connect(g);
      g.connect(v.in);
      this.env(g, t, 0.002, gain * amp, 0, decay * (mult === 1 ? 1 : 0.5));
      osc.start(t);
      osc.stop(t + decay + 0.08);
    }
  }

  private thump(v: Voice, ctx: AudioContext, t: number, f0: number, f1: number, gain: number, dur: number): void {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur * 0.55);
    const g = ctx.createGain();
    osc.connect(g);
    g.connect(v.in);
    this.env(g, t, 0.004, gain, 0, dur);
    osc.start(t);
    osc.stop(t + dur + 0.08);
  }

  private whoosh(
    v: Voice,
    ctx: AudioContext,
    t: number,
    f0: number,
    f1: number,
    q: number,
    gain: number,
    dur: number
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = q;
    bp.frequency.setValueAtTime(f0, t);
    bp.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur * 0.6);
    const g = ctx.createGain();
    src.connect(bp);
    bp.connect(g);
    g.connect(v.in);
    this.env(g, t, dur * 0.35, gain, 0, dur * 0.65);
    src.start(t, Math.random());
    src.stop(t + dur + 0.1);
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
      this.master.gain.setTargetAtTime(next ? 0.42 : 0.0, now, 0.08);
      if (next) {
        this.startAmbientBed(ctx);
      } else {
        this.stopAmbientBed();
      }
    } catch {
      // safe no-op if audio graph fails in restricted runtimes
    }
  }

  /** Radio-vault ambience bed: brown rumble + air hiss + saw drone + shimmer + beacons. */
  private startAmbientBed(ctx: AudioContext): void {
    if (!this.master || this.bedSources.length > 0) return;
    try {
      const now = ctx.currentTime;
      const sources: AudioScheduledSourceNode[] = [];
      const gains: GainNode[] = [];

      const bedGain = ctx.createGain();
      bedGain.gain.setValueAtTime(0.001, now);
      bedGain.gain.setTargetAtTime(0.03, now, 0.6);
      const brown = ctx.createBufferSource();
      brown.buffer = this.getBrownBuffer(ctx);
      brown.loop = true;
      const brownLp = ctx.createBiquadFilter();
      brownLp.type = 'lowpass';
      brownLp.frequency.value = 240;
      brownLp.Q.value = 0.7;
      brown.connect(brownLp);
      brownLp.connect(bedGain);
      bedGain.connect(this.master);
      brown.start(now);
      sources.push(brown);
      gains.push(bedGain);

      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.001, now);
      airGain.gain.setTargetAtTime(0.011, now, 0.8);
      const air = ctx.createBufferSource();
      air.buffer = this.getNoiseBuffer(ctx);
      air.loop = true;
      const airBp = ctx.createBiquadFilter();
      airBp.type = 'bandpass';
      airBp.frequency.value = 600;
      airBp.Q.value = 0.7;
      this.airBpRef = airBp;
      air.connect(airBp);
      airBp.connect(airGain);
      airGain.connect(this.master);
      const airLfo = ctx.createOscillator();
      airLfo.type = 'sine';
      airLfo.frequency.value = 0.05;
      const airLfoGain = ctx.createGain();
      airLfoGain.gain.value = 180;
      airLfo.connect(airLfoGain);
      airLfoGain.connect(airBp.frequency);
      air.start(now);
      airLfo.start(now);
      sources.push(air, airLfo);
      gains.push(airGain);

      // Sub-bass root: follows the chord progression root, kept warm via lowpass.
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.setTargetAtTime(0.038, now, 1.1);
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.value = midiHz(45 - 12); // A1 root of the Am chord
      const sawLp = ctx.createBiquadFilter();
      sawLp.type = 'lowpass';
      sawLp.frequency.value = 220;
      sawLp.Q.value = 0.8;
      this.sawLpRef = sawLp;
      this.subRef = sub;
      sub.connect(sawLp);
      sawLp.connect(subGain);
      subGain.connect(this.master);
      sub.start(now);
      sources.push(sub);
      gains.push(subGain);

      // Pad bus: chord voices (spawned per progression step) land here, then
      // through one shared lowpass that motion energy can open up.
      const padBus = ctx.createGain();
      padBus.gain.setValueAtTime(0.001, now);
      padBus.gain.setTargetAtTime(0.5, now, 1.4);
      const padLp = ctx.createBiquadFilter();
      padLp.type = 'lowpass';
      padLp.frequency.value = 780;
      padLp.Q.value = 0.6;
      this.padLpRef = padLp;
      this.padBusRef = padBus;
      padBus.connect(padLp);
      padLp.connect(this.master);
      if (this.reverb) {
        const send = ctx.createGain();
        send.gain.value = 0.25;
        padBus.connect(send);
        send.connect(this.reverb);
      }
      gains.push(padBus);

      this.bedSources = sources;
      this.bedGains = gains;
      this.startChordScheduler(ctx);
      this.scheduleMotif();
    } catch {
      // ignore
    }
  }

  /** Warm progression: Am(add9) → Fmaj7 → Cmaj7 → G(add9), 9 s per chord. */
  private static readonly CHORDS: number[][] = [
    [45, 52, 57, 64],
    [41, 48, 57, 64],
    [48, 55, 64, 71],
    [43, 50, 57, 62],
  ];
  private static readonly CHORD_DUR = 9;

  /** Lookahead scheduler: spawns the next chord before the previous one fades. */
  private startChordScheduler(ctx: AudioContext): void {
    this.nextChordAt = ctx.currentTime + 0.15;
    this.chordIdx = 0;
    const tick = (): void => {
      const c = this.ctx;
      if (!c || !this.enabled) return;
      while (this.nextChordAt < c.currentTime + 4) {
        this.spawnChord(this.nextChordAt, SoundEngine.CHORDS[this.chordIdx % SoundEngine.CHORDS.length]);
        this.nextChordAt += SoundEngine.CHORD_DUR;
        this.chordIdx += 1;
      }
      const now = c.currentTime;
      this.padNodes = this.padNodes.filter((p) => p.end > now);
    };
    tick();
    this.chordTimer = window.setInterval(tick, 2500);
  }

  /** One chord: four detuned triangle voices with a slow attack/release envelope. */
  private spawnChord(t: number, notes: number[]): void {
    const ctx = this.ctx;
    const bus = this.padBusRef;
    if (!ctx || !bus) return;
    try {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(1, t + 2.8);
      g.gain.setValueAtTime(1, t + SoundEngine.CHORD_DUR - 1.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t + SoundEngine.CHORD_DUR + 3.4);
      g.connect(bus);

      const stopAt = t + SoundEngine.CHORD_DUR + 3.6;
      for (const n of notes) {
        const hz = midiHz(n);
        for (const detune of [-5, 6]) {
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.value = hz;
          osc.detune.value = detune;
          const og = ctx.createGain();
          og.gain.value = 0.014;
          osc.connect(og);
          og.connect(g);
          osc.start(t);
          osc.stop(stopAt);
          this.padNodes.push({ src: osc, end: stopAt });
        }
      }

      // Sub root glides to this chord's root (one octave down).
      if (this.subRef) {
        this.subRef.frequency.setTargetAtTime(midiHz(notes[0] - 12), t, 0.9);
      }
    } catch {
      // ignore
    }
  }

  /** Sparse pentatonic motifs (3–4 stepwise notes) instead of random beacons. */
  private scheduleMotif(): void {
    if (this.motifTimer !== null) {
      window.clearTimeout(this.motifTimer);
    }
    const delay = 6500 + Math.random() * 6000;
    this.motifTimer = window.setTimeout(() => {
      this.motifTimer = null;
      if (!this.enabled || !this.ctx) return;
      const ctx = this.ctx;
      try {
        const voice = this.makeVoice(ctx, Math.random() * 1.2 - 0.6, 0.6);
        if (voice) {
          const now = ctx.currentTime + 0.05;
          const step = [ -1, 1, 1, 2, -1 ][Math.floor(Math.random() * 5)];
          this.motifIdx = Math.min(PENTA.length - 1, Math.max(0, this.motifIdx + step));
          const base = PENTA[this.motifIdx];
          const offsets = [0, 0.38, 0.74, 1.15].slice(0, 3 + (Math.random() < 0.4 ? 1 : 0));
          offsets.forEach((off, i) => {
            const n = base + (i === 2 ? 2 : i === 3 ? -2 : 0);
            this.blip(voice, ctx, now + off, 'triangle', midiHz(n + 12), midiHz(n + 12), 0.04, 1.1, 0.02);
          });
        }
      } catch {
        // ignore
      }
      this.scheduleMotif();
    }, delay);
  }

  private stopAmbientBed(): void {
    const sources = this.bedSources;
    const gains = this.bedGains;
    this.bedSources = [];
    this.bedGains = [];
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.motifTimer !== null) {
      window.clearTimeout(this.motifTimer);
      this.motifTimer = null;
    }
    for (const p of this.padNodes) {
      try {
        p.src.stop();
      } catch {
        // ignore
      }
    }
    this.padNodes = [];
    this.subRef = null;
    this.padBusRef = null;
    this.padLpRef = null;
    if (sources.length === 0) return;

    const now = this.ctx?.currentTime ?? 0;
    try {
      for (const g of gains) {
        g.gain.cancelScheduledValues(now);
        g.gain.setTargetAtTime(0.0001, now, 0.06);
      }
      const stopAt = this.ctx ? now + 0.2 : 0;
      for (const src of sources) {
        try {
          if (this.ctx) src.stop(stopAt);
          else src.stop();
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }
  }

  /** Dial load sweep intro rush (plays immediately if running, or fires the moment ctx wakes). */
  public playGateIntroSweep(): void {
    if (!this.enabled || this.gateBootPlayed) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    if (ctx.state !== 'running') {
      this.pendingGateSweep = true;
      return;
    }
    this.pendingGateSweep = false;
    this.gateBootPlayed = true;
    try {
      const now = ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0.48, now, 0.015);

      const centerVoice = this.makeVoice(ctx, 0, 0.45);
      if (!centerVoice) return;
      this.thump(centerVoice, ctx, now, 118, 42, 0.24, 0.38);
      this.whoosh(centerVoice, ctx, now, 240, 2100, 1.5, 0.22, 1.9);

      // Rotating 6-step stereo spiderweb silk harmonic cascade over the 2.2s sweep
      const delays = [0.05, 0.28, 0.54, 0.84, 1.18, 1.54];
      delays.forEach((d, k) => {
        const pan = Math.sin((k / delays.length) * Math.PI * 2) * 0.65;
        const v = this.makeVoice(ctx, pan, 0.42);
        if (!v) return;
        const note = PENTA[k % PENTA.length] + (k >= 4 ? 12 : 0);
        this.noiseBurst(v, ctx, now + d, 2600 + k * 240, 1.5, 0.055, 0.016);
        this.metalStrike(v, ctx, now + d, midiHz(note), 0.085, 0.34);
      });
    } catch {
      // ignore
    }
  }

  /** Sector unlock ping clocked around the 2.5s spiderweb sweep animation. */
  public playGateSectorUnlock(sectorIdx: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master || ctx.state !== 'running') return;
    try {
      const pan = Math.sin((sectorIdx / 12) * Math.PI * 2) * 0.65;
      const voice = this.makeVoice(ctx, pan, 0.38);
      if (!voice) return;
      const now = ctx.currentTime;
      const note = PENTA[sectorIdx % PENTA.length] + 12;
      this.noiseBurst(voice, ctx, now, 2800 + sectorIdx * 140, 1.6, 0.072, 0.016);
      this.metalStrike(voice, ctx, now, midiHz(note), 0.072, 0.2);
    } catch {
      // ignore
    }
  }

  /** Warm harmonic sonar lock chime when 'CLICK TO TUNE IN' illuminates. */
  public playGateTuneReady(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master || ctx.state !== 'running') return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.5);
      if (!voice) return;
      const now = ctx.currentTime;
      this.thump(voice, ctx, now, 118, 52, 0.22, 0.26);
      this.metalStrike(voice, ctx, now + 0.02, midiHz(69), 0.09, 0.55);
      this.blip(voice, ctx, now + 0.06, 'sine', midiHz(81), midiHz(81), 0.085, 0.65, 0.02);
    } catch {
      // ignore
    }
  }

  /** Dial wedge hover tick: noise click + tuned metal partial (gate ring). */
  public playGateSweepTick(wedgeIdx: number): void {
    if (!this.enabled) return;
    const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (perfNow - this.lastGateTickMs < 45) return;
    this.lastGateTickMs = perfNow;

    const ctx = this.ensureContext();
    if (!ctx || !this.master || ctx.state !== 'running') return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.28);
      if (!voice) return;
      const now = ctx.currentTime;
      this.noiseBurst(voice, ctx, now, 2400, 1.4, 0.075, 0.016);
      this.metalStrike(voice, ctx, now, midiHz(PENTA[wedgeIdx % PENTA.length] + 12), 0.058, 0.12);
    } catch {
      // ignore
    }
  }

  /** Mechanical relay click when the tune-in orb is triggered (pre-warp). */
  public playGateTuneClick(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.3);
      if (!voice) return;
      const now = ctx.currentTime;
      this.thump(voice, ctx, now, 95 * 1.25, 38, 0.18, 0.12);
      this.noiseBurst(voice, ctx, now, 2400, 1.4, 0.1, 0.012);
      this.noiseBurst(voice, ctx, now + 0.004, 900, 2.2, 0.06, 0.03);
      this.noiseBurst(voice, ctx, now + 0.018 + Math.random() * 0.008, 5200, 1.0, 0.04, 0.02);
    } catch {
      // ignore
    }
  }

  /** 3-stage gate -> featured portal warp (reference-tuned to A pentatonic). */
  public playGatePortalTransition(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;

    try {
      const now = ctx.currentTime;
      const voice = this.makeVoice(ctx, 0, 0.35);
      if (!voice) return;

      // Stage 1 (0ms): filtered air-rush warp sweep + charge tone
      this.whoosh(voice, ctx, now, 180, 1450, 1.8, 0.16, 0.55);
      this.blip(voice, ctx, now, 'sine', 150, 520, 0.14, 0.34, 0.34);

      // Stage 2 (280ms): sub-bass drop + 5-note A-pentatonic crystalline arpeggio
      const t2 = now + 0.28;
      this.thump(voice, ctx, t2, 118, 38, 0.28, 0.48);
      const arpNotes = [69, 72, 76, 81, 88]; // A4 C5 E5 A5 E6
      arpNotes.forEach((n, i) => {
        const nt = t2 + i * 0.075;
        this.blip(voice, ctx, nt, i % 2 === 0 ? 'sine' : 'triangle', midiHz(n), midiHz(n), 0.085, 0.4, 0.02);
      });

      // Stage 3 (760ms): mechanical gantry lock thump + arrival ping
      const t3 = now + 0.76;
      this.thump(voice, ctx, t3, 160, 64, 0.16, 0.09);
      this.metalStrike(voice, ctx, t3 + 0.02, midiHz(81), 0.05, 0.5);
      this.blip(voice, ctx, t3 + 0.02, 'sine', midiHz(76), midiHz(76), 0.07, 0.34, 0.02);
    } catch {
      // ignore
    }
  }

  public playTuneIn(): void {
    this.playGatePortalTransition();
  }

  /** Rack slide hover tick (HeroVault station rack). */
  public playRackSlide(isTop: boolean): void {
    if (!this.enabled) return;
    const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (perfNow - this.lastRackTickMs < 75) return;
    this.lastRackTickMs = perfNow;

    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, isTop ? 0.2 : -0.2, 0.25);
      if (!voice) return;
      const now = ctx.currentTime;
      this.noiseBurst(voice, ctx, now, isTop ? 1600 : 1200, 3.2, 0.038, 0.065);
      const baseHz = isTop ? 880 : 740;
      this.blip(voice, ctx, now, 'triangle', baseHz, baseHz * 1.15, 0.055, 0.045, 0.032);
    } catch {
      // ignore
    }
  }

  /** Station dolly: rail thump + pentatonic chime. */
  public playStationDolly(idx: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.3);
      if (!voice) return;
      const now = ctx.currentTime;
      const hz = midiHz(PENTA[Math.abs(idx) % PENTA.length] + 12);
      this.thump(voice, ctx, now, 92, 54, 0.11, 0.08);
      this.blip(voice, ctx, now + 0.015, 'sine', hz, hz, 0.075, 0.24, 0.015);
    } catch {
      // ignore
    }
  }

  /** Work row morph tick. */
  public playWorkMorph(idx: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.25);
      if (!voice) return;
      const now = ctx.currentTime;
      const base = midiHz(PENTA[Math.abs(idx) % PENTA.length] + 12);
      this.blip(voice, ctx, now, 'triangle', base, base, 0.055, 0.11, 0.032);
      this.blip(voice, ctx, now + 0.032, 'sine', base * 1.5, base * 1.5, 0.05, 0.11, 0.032);
    } catch {
      // ignore
    }
  }

  /** Work -> About murmuration peel: air shimmer + elastic tension thump. */
  public playWorkToAboutPeel(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.35);
      if (!voice) return;
      const now = ctx.currentTime;
      this.whoosh(voice, ctx, now, 240, 1280, 2.4, 0.095, 0.36);
      this.whoosh(voice, ctx, now + 0.36, 1280, 360, 2.4, 0.07, 0.36);
      this.thump(voice, ctx, now + 0.26, 132, 52, 0.14, 0.28);
    } catch {
      // ignore
    }
  }

  /** About timeline chapter node ping (upper pentatonic). */
  public playAboutNode(idx: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.4);
      if (!voice) return;
      const now = ctx.currentTime;
      const hz = midiHz(PENTA[Math.abs(idx) % PENTA.length] + 12);
      this.blip(voice, ctx, now, 'sine', hz, hz, 0.068, 0.26, 0.01);
    } catch {
      // ignore
    }
  }

  /** Featured <-> Full mode switch chime (A pentatonic triads). */
  public playModeSwitch(mode: 'featured' | 'full'): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.3);
      if (!voice) return;
      const now = ctx.currentTime;
      const notes = mode === 'full' ? [69, 76, 81] : [81, 72, 57];
      notes.forEach((n, i) => {
        const t = now + i * 0.045;
        this.blip(voice, ctx, t, 'sine', midiHz(n), midiHz(n), 0.065, 0.16, 0.02);
      });
    } catch {
      // ignore
    }
  }

  /** Directional noise whoosh layered under the Featured <-> Full transition. */
  public playModeWhoosh(dir: 'up' | 'down'): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.3);
      if (!voice) return;
      const now = ctx.currentTime;
      if (dir === 'up') {
        this.whoosh(voice, ctx, now, 260, 2600, 1.6, 0.09, 0.5);
      } else {
        this.whoosh(voice, ctx, now, 2600, 220, 1.6, 0.08, 0.5);
      }
    } catch {
      // ignore
    }
  }

  /** Motion-reactive bed brightness: scroll velocity opens air bandpass + drone lowpass (reference pattern: skhiladze on()). */
  public setMotionEnergy(v: number): void {
    if (!this.ctx || !this.enabled) return;
    const e = Math.min(1, Math.max(0, v));
    const now = this.ctx.currentTime;
    try {
      if (this.airBpRef) this.airBpRef.frequency.setTargetAtTime(600 + e * 1500, now, 0.25);
      if (this.sawLpRef) this.sawLpRef.frequency.setTargetAtTime(220 + e * 900, now, 0.3);
      if (this.padLpRef) this.padLpRef.frequency.setTargetAtTime(780 + e * 1900, now, 0.3);
    } catch {
      // ignore
    }
  }

  /** Soft section-change air shift (quieter cousin of playModeWhoosh). */
  public playSectionShift(dir: 'up' | 'down'): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.25);
      if (!voice) return;
      const now = ctx.currentTime;
      if (dir === 'up') {
        this.whoosh(voice, ctx, now, 180, 1500, 1.2, 0.05, 0.35);
      } else {
        this.whoosh(voice, ctx, now, 1500, 180, 1.2, 0.045, 0.35);
      }
    } catch {
      // ignore
    }
  }

  /** Flock arrival at Showreel station: sub thump + bright metal chime stack. */
  public playFlockArrival(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.45);
      if (!voice) return;
      const now = ctx.currentTime;
      this.thump(voice, ctx, now, 110, 40, 0.2, 0.3);
      this.metalStrike(voice, ctx, now + 0.01, midiHz(81), 0.06, 0.5);
      this.blip(voice, ctx, now + 0.02, 'sine', midiHz(76), midiHz(76), 0.07, 0.4, 0.02);
    } catch {
      // ignore
    }
  }

  /** FullArchive radial dial detent per hovered item. */
  public playArchiveDetent(idx: number): void {
    if (!this.enabled) return;
    const perfNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (perfNow - this.lastDetentMs < 60) return;
    this.lastDetentMs = perfNow;

    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.3);
      if (!voice) return;
      const now = ctx.currentTime;
      this.noiseBurst(voice, ctx, now, 3000, 2.0, 0.03, 0.01);
      this.metalStrike(voice, ctx, now, midiHz(PENTA[Math.abs(idx) % PENTA.length] + 12), 0.028, 0.07);
    } catch {
      // ignore
    }
  }

  /** Generic UI tick. */
  public playTick(freq = 640): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.2);
      if (!voice) return;
      const now = ctx.currentTime;
      this.blip(voice, ctx, now, 'triangle', freq, freq, 0.065, 0.045, 0.01);
    } catch {
      // ignore
    }
  }

  /** Modal / lightbox open: rising A-pentatonic stack. */
  public playOpen(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.3);
      if (!voice) return;
      const now = ctx.currentTime;
      [69, 76, 81].forEach((n, i) => {
        const t = now + i * 0.045;
        this.blip(voice, ctx, t, 'sine', midiHz(n), midiHz(n), 0.075, 0.25, 0.02);
      });
    } catch {
      // ignore
    }
  }

  /** Modal / lightbox close: falling two-note. */
  public playClose(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    try {
      const voice = this.makeVoice(ctx, 0, 0.3);
      if (!voice) return;
      const now = ctx.currentTime;
      [76, 69].forEach((n, i) => {
        const t = now + i * 0.04;
        this.blip(voice, ctx, t, 'sine', midiHz(n), midiHz(n), 0.06, 0.16, 0.02);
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