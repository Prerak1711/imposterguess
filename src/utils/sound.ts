// Subtle synthesized Web Audio effects — no external audio files required.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      const saved = window.localStorage.getItem('gtwi_sound_muted');
      this.muted = saved === '1';
    } catch {
      this.muted = false;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      window.localStorage.setItem('gtwi_sound_muted', muted ? '1' : '0');
    } catch {
      // ignore
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delay = 0,
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click(): void {
    this.tone(520, 340, 0.06, 'triangle', 0.05);
  }

  decryptStart(): void {
    // Low intelligence terminal power-up hum
    this.tone(110, 165, 0.42, 'sine', 0.04, 0);
    // Subtle staggered encrypted data chirps
    const freqs = [520, 680, 590, 760, 640, 820, 710, 900];
    freqs.forEach((f, idx) => {
      this.tone(f, f * 0.92, 0.045, 'triangle', 0.018, 0.08 + idx * 0.14);
    });
  }

  decryptReveal(): void {
    // Refined golden + purple lock-in chime
    this.tone(329.63, 329.63, 0.36, 'sine', 0.05, 0);
    this.tone(493.88, 493.88, 0.42, 'triangle', 0.042, 0.05);
    this.tone(659.25, 659.25, 0.56, 'sine', 0.036, 0.11);
  }

  wordSecure(): void {
    // Quiet privacy seal tone
    this.tone(420, 210, 0.14, 'triangle', 0.042, 0);
    this.tone(190, 140, 0.12, 'sine', 0.03, 0.06);
  }

  clueSubmit(): void {
    this.tone(440, 440, 0.09, 'triangle', 0.06);
    this.tone(660, 660, 0.12, 'sine', 0.06, 0.06);
  }

  voteLock(): void {
    this.tone(190, 110, 0.14, 'triangle', 0.09);
  }

  tick(): void {
    this.tone(880, 720, 0.04, 'sine', 0.03);
  }

  phaseShift(): void {
    this.tone(330, 330, 0.14, 'sine', 0.06);
    this.tone(495, 495, 0.2, 'sine', 0.05, 0.09);
  }

  revealCrewWin(): void {
    this.tone(392, 392, 0.22, 'triangle', 0.07, 0);
    this.tone(493.88, 493.88, 0.22, 'triangle', 0.07, 0.1);
    this.tone(587.33, 587.33, 0.36, 'sine', 0.08, 0.2);
  }

  revealImposterWin(): void {
    this.tone(293.66, 260, 0.28, 'sawtooth', 0.045, 0);
    this.tone(220, 174.61, 0.42, 'triangle', 0.08, 0.14);
  }
}

export const sound = new SoundEngine();
