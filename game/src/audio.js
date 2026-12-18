// Tiny WebAudio synth: no audio files, just oscillators with envelopes.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, startOffset, duration, type, volume) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + startOffset;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export const sfx = {
  select() {
    tone(660, 0, 0.08, "sine", 0.08);
  },
  play() {
    tone(330, 0, 0.12, "triangle", 0.16);
    tone(495, 0.05, 0.14, "triangle", 0.14);
  },
  enemyPlay() {
    tone(220, 0, 0.14, "sawtooth", 0.06);
    tone(174, 0.06, 0.16, "sawtooth", 0.05);
  },
  resonance() {
    tone(880, 0, 0.22, "sine", 0.12);
    tone(1320, 0.08, 0.28, "sine", 0.1);
  },
  damage() {
    tone(90, 0, 0.3, "sine", 0.32);
    tone(60, 0.03, 0.34, "triangle", 0.26);
  },
  heal() {
    tone(523, 0, 0.18, "sine", 0.1);
    tone(784, 0.09, 0.22, "sine", 0.1);
  },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.34, "triangle", 0.16));
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.38, "triangle", 0.15));
  },
};
