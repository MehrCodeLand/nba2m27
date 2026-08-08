export class AudioManager {
  constructor() {
    this.context = null;
    this.enabled = true;
    this.masterGain = null;
    this.noiseBuffer = null;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (this.masterGain) {
      this.masterGain.gain.value = enabled ? 0.5 : 0;
    }
  }

  ensureContext() {
    if (this.context) {
      return this.context;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return null;
    }
    this.context = new AudioContextClass();
    this.masterGain = this.context.createGain();
    this.masterGain.gain.value = this.enabled ? 0.5 : 0;
    this.masterGain.connect(this.context.destination);
    this.noiseBuffer = this.createNoiseBuffer();
    return this.context;
  }

  resume() {
    const context = this.ensureContext();
    if (context && context.state === 'suspended') {
      context.resume();
    }
  }

  createNoiseBuffer() {
    const length = this.context.sampleRate * 1.2;
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      data[index] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  tone({ frequency, duration, type = 'sine', volume = 0.4, sweepTo = null }) {
    const context = this.ensureContext();
    if (!context || !this.enabled) {
      return;
    }
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    if (sweepTo) {
      oscillator.frequency.exponentialRampToValueAtTime(sweepTo, context.currentTime + duration);
    }
    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(this.masterGain);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  }

  noise({ duration = 0.3, volume = 0.3, frequency = 1800, quality = 1, sweepTo = null }) {
    const context = this.ensureContext();
    if (!context || !this.enabled) {
      return;
    }
    const source = context.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, context.currentTime);
    filter.Q.value = quality;
    if (sweepTo) {
      filter.frequency.exponentialRampToValueAtTime(sweepTo, context.currentTime + duration);
    }
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start();
    source.stop(context.currentTime + duration);
  }

  swish() {
    this.noise({ duration: 0.32, volume: 0.35, frequency: 3600, quality: 0.7, sweepTo: 900 });
  }

  clank() {
    this.tone({ frequency: 320, duration: 0.18, type: 'triangle', volume: 0.28, sweepTo: 180 });
  }

  whistle() {
    this.tone({ frequency: 2300, duration: 0.26, type: 'square', volume: 0.16, sweepTo: 2600 });
  }

  buzzer() {
    this.tone({ frequency: 180, duration: 0.9, type: 'sawtooth', volume: 0.24 });
  }

  cheer(intensity = 1) {
    this.noise({
      duration: 0.9 * intensity,
      volume: 0.24 * intensity,
      frequency: 900,
      quality: 0.4,
      sweepTo: 1600
    });
  }

  pass() {
    this.noise({ duration: 0.1, volume: 0.18, frequency: 2200, quality: 1.2 });
  }

  select() {
    this.tone({ frequency: 620, duration: 0.08, type: 'square', volume: 0.12 });
  }

  confirm() {
    this.tone({ frequency: 880, duration: 0.16, type: 'square', volume: 0.14, sweepTo: 1320 });
  }
}
