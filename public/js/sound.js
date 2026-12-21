// Web Audio API sound effects synthesizer (zero external audio files needed)
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('scribble_muted') === '1';
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('scribble_muted', this.muted ? '1' : '0');
    return this.muted;
  }

  tone(freq, duration = 0.12, type = 'sine', volume = 0.14, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.tone(540, 0.06, 'triangle', 0.09);
  }

  join() {
    this.tone(440, 0.1, 'sine', 0.11, 0);
    this.tone(660, 0.14, 'sine', 0.11, 0.07);
  }

  leave() {
    this.tone(420, 0.1, 'sine', 0.09, 0);
    this.tone(300, 0.14, 'sine', 0.09, 0.07);
  }

  turnStart() {
    this.tone(523.25, 0.12, 'triangle', 0.12, 0);
    this.tone(659.25, 0.12, 'triangle', 0.12, 0.09);
    this.tone(783.99, 0.18, 'triangle', 0.12, 0.18);
  }

  tick(urgent = false) {
    this.tone(urgent ? 880 : 620, 0.055, 'square', urgent ? 0.065 : 0.035);
  }

  correctGuess() {
    this.tone(523.25, 0.12, 'triangle', 0.14, 0);
    this.tone(659.25, 0.12, 'triangle', 0.14, 0.08);
    this.tone(1046.5, 0.24, 'triangle', 0.15, 0.16);
  }

  closeGuess() {
    this.tone(392, 0.09, 'sine', 0.1, 0);
    this.tone(440, 0.09, 'sine', 0.08, 0.08);
  }

  turnEnd() {
    this.tone(392, 0.16, 'triangle', 0.12, 0);
    this.tone(329.63, 0.24, 'triangle', 0.12, 0.12);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, i === notes.length - 1 ? 0.42 : 0.14, 'triangle', 0.15, i * 0.11);
    });
  }
}
