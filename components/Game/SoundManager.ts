'use client';

class SoundManager {
  private ctx: AudioContext | null = null;

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  private playTone(freq: number, type: OscillatorType, duration: number, volume: number = 0.1) {
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playDot() {
    this.playTone(440, 'sine', 0.05, 0.05);
  }

  playPowerPellet() {
    this.playTone(880, 'square', 0.1, 0.05);
  }

  playGhostEat() {
    this.playTone(220, 'sawtooth', 0.3, 0.1);
    setTimeout(() => this.playTone(440, 'sawtooth', 0.2, 0.1), 100);
  }

  playDeath() {
    this.playTone(110, 'square', 0.5, 0.1);
    setTimeout(() => this.playTone(82, 'square', 0.5, 0.1), 200);
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, 'triangle', 0.2, 0.1), i * 150);
    });
  }
}

export const soundManager = new SoundManager();
