// Sprout Valley — tiny procedural sound effects, no audio files.
// Every effect is a few oscillators through one gain node, made on the fly.

let ctx = null;
let muted = false;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** One short tone: frequency, length in seconds, shape and volume. */
function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  /** A soft pop when a seed goes into the soil. */
  plant() { tone(320, 0.09, 'triangle', 0.1, 0, 180); },
  /** A falling sprinkle when the can waters a plot. */
  water() {
    tone(900, 0.16, 'sine', 0.07, 0, 420);
    tone(1200, 0.12, 'sine', 0.05, 0.05, 600);
  },
  /** A happy little arpeggio when a crop is harvested. */
  harvest() {
    tone(523, 0.1, 'triangle', 0.11);
    tone(659, 0.1, 'triangle', 0.11, 0.07);
    tone(784, 0.14, 'triangle', 0.12, 0.14);
  },
  /** A bright ding when coins land in the purse. */
  coin() { tone(988, 0.12, 'sine', 0.09); tone(1319, 0.16, 'sine', 0.08, 0.06); },
  /** A low buzz when an action cannot be done. */
  error() { tone(160, 0.14, 'square', 0.05); },
  /** A gentle chime when the day ends and the garden sleeps. */
  night() { tone(392, 0.22, 'sine', 0.07); tone(330, 0.3, 'sine', 0.06, 0.12); },
  /** A shovel scrape when a weed is cleared. */
  dig() { tone(220, 0.1, 'sawtooth', 0.05, 0, 90); },
  /** A rising sparkle when the season goal is reached. */
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.1, i * 0.09));
  },
};

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }
