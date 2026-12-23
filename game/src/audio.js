// audio.js — tiny WebAudio synth: countdown beeps, pickups, boosts, spins and
// a soft engine hum. Everything is generated; no audio files ship.

let ctx = null, engineOsc = null, engineGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineGain = ctx.createGain();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 60;
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}

export function engineSound(speedRatio, racing) {
  if (!ctx || !engineOsc) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165, t, 0.08);
  engineGain.gain.setTargetAtTime(racing ? 0.016 + speedRatio * 0.02 : 0, t, 0.12);
}

function tone(freq, dur, type = 'square', vol = 0.05, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  countBeep: () => tone(440, 0.16, 'square', 0.06),
  goBeep: () => tone(880, 0.42, 'square', 0.07),
  pickup: () => { tone(660, 0.09, 'triangle', 0.06); tone(990, 0.12, 'triangle', 0.06, null, 0.08); },
  itemReady: () => tone(1320, 0.1, 'triangle', 0.05),
  boost: () => tone(300, 0.45, 'sawtooth', 0.045, 980),
  shield: () => tone(520, 0.3, 'sine', 0.06, 1040),
  spin: () => tone(700, 0.5, 'square', 0.05, 140),
  sprocket: () => tone(1200, 0.3, 'sawtooth', 0.035, 500),
  lap: () => { tone(784, 0.12, 'triangle', 0.06); tone(1046, 0.18, 'triangle', 0.06, null, 0.11); },
  finish: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.07, null, i * 0.14)),
};
