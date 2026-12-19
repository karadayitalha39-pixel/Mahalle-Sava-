// Synthesized 1990s CPS-2 style arcade SFX & Turkish-flavored synth bassline groove

class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private beatStep = 0;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusic();
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  public playUiMove(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(680, t + 0.045);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  public playUiConfirm(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t + idx * 0.045);
      gain.gain.setValueAtTime(0.075, t + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.045 + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + idx * 0.045);
      osc.stop(t + idx * 0.045 + 0.12);
    });
  }

  public playWhoosh(heavy = false): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(heavy ? 650 : 1200, t);
    filter.frequency.exponentialRampToValueAtTime(heavy ? 180 : 380, t + (heavy ? 0.16 : 0.1));
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.14 : 0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.17 : 0.1));
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.2);
  }

  public playHit(heavy = false, combo = 1): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const pitchBoost = Math.min(combo * 14, 90);

    // Impact punch thud
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime((heavy ? 175 : 220) + pitchBoost, t);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 38 : 65, t + (heavy ? 0.17 : 0.1));
    oscGain.gain.setValueAtTime(heavy ? 0.26 : 0.18, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.18 : 0.11));
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);

    // Crisp arcade slap noise
    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(heavy ? 2400 : 1800, t);
      filter.frequency.exponentialRampToValueAtTime(300, t + (heavy ? 0.14 : 0.08));
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(heavy ? 0.22 : 0.14, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.15 : 0.09));
      n.connect(filter);
      filter.connect(ng);
      ng.connect(ctx.destination);
      n.start(t);
      n.stop(t + 0.18);
    }
  }

  public playBlock(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(840, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.06);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  public playSpecial(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(660, t + 0.11);
    osc.frequency.exponentialRampToValueAtTime(190, t + 0.28);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, t);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.31);
  }

  public playSuperFlash(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const chord = [220, 277.18, 329.63, 440, 659.25];
    chord.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t + i * 0.02);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, t + 0.42);
      gain.gain.setValueAtTime(0.09, t + i * 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + i * 0.02);
      osc.stop(t + 0.5);
    });
  }

  public playBossAmbush(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Dramatic slamming door impact noise burst
    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, t);
      filter.frequency.exponentialRampToValueAtTime(180, t + 0.36);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.32, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      n.connect(filter);
      filter.connect(ng);
      ng.connect(ctx.destination);
      n.start(t);
      n.stop(t + 0.4);
    }

    // Heavy arcade challenger warning chord + rising siren
    const hits = [
      { f: 110, start: 0, dur: 0.45 },
      { f: 164.81, start: 0.04, dur: 0.45 },
      { f: 220, start: 0.18, dur: 0.5 },
      { f: 233.08, start: 0.32, dur: 0.6 },
    ];
    hits.forEach(({ f, start, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t + start);
      osc.frequency.exponentialRampToValueAtTime(f * 0.94, t + start + dur);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1500, t + start);
      gain.gain.setValueAtTime(0.14, t + start);
      gain.gain.exponentialRampToValueAtTime(0.001, t + start + dur);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + start);
      osc.stop(t + start + dur + 0.04);
    });
  }

  public playRoundBell(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.07);
      gain.gain.setValueAtTime(0.14, t + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.07 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + idx * 0.07);
      osc.stop(t + idx * 0.07 + 0.3);
    });
  }

  public playKO(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Deep arcade KO gong
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.72);
    osc2.frequency.setValueAtTime(220, t);
    osc2.frequency.exponentialRampToValueAtTime(48, t + 0.68);
    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.exponentialRampToValueAtTime(140, t + 0.72);
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc2.start(t);
    osc.stop(t + 0.85);
    osc2.stop(t + 0.85);

    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.24, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      n.connect(ng);
      ng.connect(ctx.destination);
      n.start(t);
      n.stop(t + 0.4);
    }
  }

  public playVictoryFanfare(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Hijaz-inspired celebratory arcade riff
    const notes = [
      { f: 293.66, d: 0.1 },
      { f: 311.13, d: 0.1 },
      { f: 369.99, d: 0.14 },
      { f: 440, d: 0.12 },
      { f: 369.99, d: 0.1 },
      { f: 440, d: 0.45 },
    ];
    let offset = 0;
    notes.forEach(({ f, d }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, t + offset);
      gain.gain.setValueAtTime(0.08, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + offset);
      osc.stop(t + offset + d + 0.02);
      offset += d * 0.92;
    });
  }

  public startMusic(): void {
    if (this.musicTimer !== null || this.muted || !this.musicEnabled) return;
    // Upbeat 1990s CPS-2 FM-style bass groove with subtle Turkish Hijaz flavor
    const bassLine = [
      110, 0, 110, 116.54, 138.59, 0, 116.54, 110,
      98, 0, 110, 0, 146.83, 138.59, 116.54, 0,
    ];
    const leadLine = [
      0, 0, 440, 0, 554.37, 0, 466.16, 440,
      0, 0, 392, 0, 440, 466.16, 554.37, 0,
    ];
    this.beatStep = 0;
    this.musicTimer = window.setInterval(() => {
      const ctx = this.ready();
      if (!ctx || !this.musicEnabled) return;
      const t = ctx.currentTime;
      const step = this.beatStep % bassLine.length;
      const bassFreq = bassLine[step];
      const leadFreq = leadLine[step];

      if (bassFreq > 0) {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(bassFreq, t);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(480, t);
        filter.frequency.exponentialRampToValueAtTime(160, t + 0.14);
        gain.gain.setValueAtTime(0.055, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.17);
      }

      if (leadFreq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(leadFreq, t);
        gain.gain.setValueAtTime(0.022, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.15);
      }

      // Soft hi-hat tick on odd steps
      if (this.noiseBuffer && step % 2 === 1) {
        const n = ctx.createBufferSource();
        n.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 6000;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.015, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
        n.connect(hp);
        hp.connect(ng);
        ng.connect(ctx.destination);
        n.start(t);
        n.stop(t + 0.05);
      }

      this.beatStep++;
    }, 142);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const audio = new ArcadeAudio();
