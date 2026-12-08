// Procedural Web Audio API synthesizer with formant vocal screams and macabre FX
class MacabreSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private shaperCurve: Float32Array<ArrayBuffer> | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 1.6);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      channel[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private getVocalDriveCurve(): Float32Array<ArrayBuffer> {
    if (this.shaperCurve) return this.shaperCurve;
    const samples = 512;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * 3.2);
    }
    this.shaperCurve = curve;
    return curve;
  }

  /**
   * Synthesizes a male vocal cry / groan / scream using a glottal sawtooth + breath noise
   * routed through parallel vocal-tract formant bandpass filters (F1, F2, F3).
   */
  private triggerVocalCry(
    ctx: AudioContext,
    stage: number,
    options: { isFinal?: boolean } = {}
  ) {
    const now = ctx.currentTime;
    const clampedStage = Math.max(1, Math.min(6, stage));

    // Escalating vocal parameters per suffering stage (1 = tense gasp -> 6 = final dying scream)
    const profiles = [
      // 1: Startled tense grunt/gasp
      { startF: 142, peakF: 158, endF: 112, dur: 0.34, f1: 500, f2: 1050, f3: 2300, grit: 0.25, breath: 0.16, vol: 0.2 },
      // 2: Fearful trembling groan
      { startF: 162, peakF: 184, endF: 128, dur: 0.44, f1: 620, f2: 1180, f3: 2450, grit: 0.38, breath: 0.18, vol: 0.24 },
      // 3: Sharp cry of physical pain
      { startF: 195, peakF: 245, endF: 152, dur: 0.54, f1: 760, f2: 1360, f3: 2620, grit: 0.55, breath: 0.2, vol: 0.28 },
      // 4: Intense agonized scream
      { startF: 235, peakF: 305, endF: 185, dur: 0.68, f1: 860, f2: 1480, f3: 2780, grit: 0.72, breath: 0.22, vol: 0.32 },
      // 5: Desperate choking torment scream
      { startF: 265, peakF: 355, endF: 205, dur: 0.82, f1: 940, f2: 1620, f3: 2920, grit: 0.85, breath: 0.26, vol: 0.34 },
      // 6: Final agonized cry fading into a hollow breathless drop
      { startF: 255, peakF: 325, endF: 88, dur: 1.05, f1: 820, f2: 1400, f3: 2650, grit: 0.8, breath: 0.32, vol: 0.35 },
    ];

    const p = profiles[options.isFinal ? 5 : clampedStage - 1];

    // Glottal oscillator (vocal cords)
    const glottal = ctx.createOscillator();
    glottal.type = 'sawtooth';
    glottal.frequency.setValueAtTime(p.startF, now);
    glottal.frequency.exponentialRampToValueAtTime(p.peakF, now + p.dur * 0.24);
    glottal.frequency.exponentialRampToValueAtTime(p.endF, now + p.dur);

    // Sub-harmonic chest resonance
    const chest = ctx.createOscillator();
    chest.type = 'triangle';
    chest.frequency.setValueAtTime(p.startF * 0.5, now);
    chest.frequency.exponentialRampToValueAtTime(p.peakF * 0.5, now + p.dur * 0.24);
    chest.frequency.exponentialRampToValueAtTime(p.endF * 0.5, now + p.dur);

    // Nervous vocal vibrato / tremor LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(6.5 + clampedStage * 1.4, now);
    lfoGain.gain.setValueAtTime(4 + clampedStage * 2.5, now);
    lfo.connect(lfoGain);
    lfoGain.connect(glottal.frequency);

    // Breath & rasping airflow noise
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.getNoiseBuffer(ctx);
    const noiseBand = ctx.createBiquadFilter();
    noiseBand.type = 'bandpass';
    noiseBand.frequency.setValueAtTime(1400 + clampedStage * 180, now);
    noiseBand.Q.setValueAtTime(1.4, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(p.breath, now);

    // Vocal drive waveshaper for hoarse scream texture
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.getVocalDriveCurve();
    shaper.oversample = '2x';

    const glottalMix = ctx.createGain();
    glottalMix.gain.setValueAtTime(0.75 + p.grit * 0.35, now);

    const chestGain = ctx.createGain();
    chestGain.gain.setValueAtTime(0.32, now);

    glottal.connect(glottalMix);
    chest.connect(chestGain);
    noiseSrc.connect(noiseBand);
    noiseBand.connect(noiseGain);

    glottalMix.connect(shaper);
    chestGain.connect(shaper);
    noiseGain.connect(shaper);

    // Master vocal envelope
    const vocalEnv = ctx.createGain();
    vocalEnv.gain.setValueAtTime(0.0001, now);
    vocalEnv.gain.linearRampToValueAtTime(p.vol, now + 0.045);
    vocalEnv.gain.setValueAtTime(p.vol * 0.88, now + p.dur * 0.42);
    vocalEnv.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);

    // Three parallel vocal-tract formant filters
    const formants = [
      { freq: p.f1, q: 4.5, gain: 0.9 },
      { freq: p.f2, q: 5.5, gain: 0.65 },
      { freq: p.f3, q: 6.5, gain: 0.35 },
    ];

    formants.forEach(({ freq, q, gain }) => {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(freq, now);
      if (options.isFinal) {
        bp.frequency.exponentialRampToValueAtTime(freq * 0.68, now + p.dur);
      }
      bp.Q.setValueAtTime(q, now);

      const fGain = ctx.createGain();
      fGain.gain.setValueAtTime(gain, now);

      shaper.connect(bp);
      bp.connect(fGain);
      fGain.connect(vocalEnv);
    });

    vocalEnv.connect(ctx.destination);

    glottal.start(now);
    chest.start(now);
    lfo.start(now);
    noiseSrc.start(now);

    const stopAt = now + p.dur + 0.03;
    glottal.stop(stopAt);
    chest.stop(stopAt);
    lfo.stop(stopAt);
    noiseSrc.stop(stopAt);
  }

  playCorrect() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(329.63, now);
    osc.frequency.exponentialRampToValueAtTime(493.88, now + 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playWrong(bodyStage: number) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Rope creak / heavy gallows thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sawtooth';
    const baseFreq = Math.max(52, 102 - bodyStage * 6);
    thud.frequency.setValueAtTime(baseFreq, now);
    thud.frequency.exponentialRampToValueAtTime(34, now + 0.22);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);

    thudGain.gain.setValueAtTime(0.001, now);
    thudGain.gain.linearRampToValueAtTime(0.14, now + 0.015);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    thud.connect(filter);
    filter.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.26);

    // Human vocal cry/scream when at least the head is present (stage >= 1)
    if (bodyStage >= 1) {
      this.triggerVocalCry(ctx, bodyStage);
    }
  }

  playHint() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [587.33, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);

      gain.gain.setValueAtTime(0.001, now + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.08, now + i * 0.06 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.32);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.34);
    });
  }

  playVictory() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [293.66, 369.99, 440, 587.33];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  playDefeat() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Final agonized scream of the condemned man
    this.triggerVocalCry(ctx, 6, { isFinal: true });

    // Deep funeral tolling bell beneath the scream
    [110, 164.81, 220, 233.08].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 1.25);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);

      gain.gain.setValueAtTime(0.001, now + 0.08);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.11 : 0.055, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + 0.08);
      osc.stop(now + 1.35);
    });
  }
}

export const soundFx = new MacabreSoundEngine();
