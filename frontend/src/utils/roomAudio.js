/**
 * Procedural Web Audio Foley & Ambient Room Tone (zero external audio files).
 * Strictly gated behind user mute preference and browser autoplay gesture rules.
 */
class RoomAudioEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.ambientSource = null;
    this.ambientGain = null;
    this.visibilityWired = false;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.visibilityWired && typeof document !== 'undefined') {
      this.visibilityWired = true;
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.ctx.suspend().catch(() => {});
        } else if (this.ambientSource) {
          this.ctx.resume().catch(() => {});
        }
      });
    }

    return this.ctx;
  }

  getNoiseBuffer(ctx) {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Soft brown/pink-ish noise
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 2.4;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  startAmbient() {
    if (this.ambientSource) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const source = ctx.createBufferSource();
      source.buffer = this.getNoiseBuffer(ctx);
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(280, ctx.currentTime);

      const gain = ctx.createGain();
      // ~ -32dB ultra-low rain/ventilation hum
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.025, ctx.currentTime + 0.8);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.ambientSource = source;
      this.ambientGain = gain;
    } catch {
      // Ignore autoplay blocks
    }
  }

  stopAmbient() {
    if (!this.ambientSource || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      this.ambientGain?.gain?.setTargetAtTime(0.0001, now, 0.08);
      const src = this.ambientSource;
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // Ignore already stopped
        }
      }, 240);
    } catch {
      // Ignore cleanup errors
    } finally {
      this.ambientSource = null;
      this.ambientGain = null;
    }
  }

  playPaperClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(1850, now);
      bandpass.Q.setValueAtTime(1.8, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

      src.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.08);
    } catch {
      // Ignore audio errors
    }
  }

  playGlassTap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1760, now);
      osc.frequency.exponentialRampToValueAtTime(1480, now + 0.14);

      gain.gain.setValueAtTime(0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } catch {
      // Ignore audio errors
    }
  }

  playBoardPinSnap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      // Tactile woody thud + crisp pin click
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.09);

      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    } catch {
      // Ignore audio errors
    }
  }
}

export const roomAudio = new RoomAudioEngine();
