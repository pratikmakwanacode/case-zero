import { roomAudio } from './roomAudio.js';

const STORAGE_KEY = 'cz_audio_muted';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.ambientOsc = null;
    this.ambientGain = null;
    this.muted = this.readMutedPreference();
  }

  readMutedPreference() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      // Off (muted) by default until the user explicitly unmutes
      return stored === null ? true : stored === 'true';
    } catch {
      return true;
    }
  }

  saveMutedPreference(nextMuted) {
    try {
      localStorage.setItem(STORAGE_KEY, String(nextMuted));
    } catch {
      // Ignore storage quota errors
    }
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

    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
    this.saveMutedPreference(this.muted);

    if (this.muted) {
      this.stopAmbient();
    } else {
      this.ensureContext();
      this.startAmbient();
      this.play('click');
    }

    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  startAmbient() {
    if (this.muted) return;
    roomAudio.startAmbient();
  }

  stopAmbient() {
    roomAudio.stopAmbient();
  }

  play(cue = 'click') {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    try {
      if (cue === 'inspect') {
        roomAudio.playPaperClick();
        return;
      }

      if (cue === 'connect') {
        roomAudio.playBoardPinSnap();
        return;
      }

      if (cue === 'mentor') {
        // Soft digital holographic chime
        [587.33, 880].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const startAt = now + idx * 0.075;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, startAt);
          gain.gain.setValueAtTime(0.04, startAt);
          gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(startAt);
          osc.stop(startAt + 0.24);
        });
        return;
      }

      // Default subtle UI click
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // Never throw on audio playback failures
    }
  }
}

export const soundEngine = new SoundEngine();
