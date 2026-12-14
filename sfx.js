// @ts-check
// Procedural Web Audio synthesizer for Lantern Ridge (zero external audio files).

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

/**
 * Create a lightweight Web Audio sound synthesizer that degrades safely in headless/Node environments.
 */
export function createGameSfx() {
  /** @type {AudioContext | null} */
  let audioCtx = null;
  let isMuted = false;

  function ensureContext() {
    if (isMuted || typeof window === 'undefined') return null;
    const AudioCtor = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  /**
   * Play a short tone envelope.
   * @param {OscillatorType} type
   * @param {number} freqStart
   * @param {number} freqEnd
   * @param {number} durationSec
   * @param {number} peakGain
   * @param {number} [delaySec]
   */
  function playTone(type, freqStart, freqEnd, durationSec, peakGain, delaySec = 0) {
    const ctx = ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  return {
    get muted() {
      return isMuted;
    },
    toggleMute() {
      isMuted = !isMuted;
      return isMuted;
    },
    unlock() {
      ensureContext();
    },
    playJump() {
      playTone('triangle', 220, 440, 0.13, 0.11);
    },
    playLand(isHard) {
      playTone('sine', isHard ? 130 : 105, 48, isHard ? 0.14 : 0.08, isHard ? 0.13 : 0.07);
    },
    /** @param {number} collectedIndex */
    playShard(collectedIndex) {
      const baseHz = PENTATONIC_HZ[collectedIndex % PENTATONIC_HZ.length];
      playTone('triangle', baseHz, baseHz * 1.02, 0.22, 0.12, 0);
      playTone('sine', baseHz * 1.5, baseHz * 1.52, 0.28, 0.08, 0.05);
    },
    playBeacon() {
      const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      chord.forEach((hz, idx) => {
        playTone('triangle', hz, hz * 1.005, 0.75, 0.09, idx * 0.075);
      });
    },
  };
}
