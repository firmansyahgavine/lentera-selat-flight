// Synthesised sound: engine hum, wind, ring chimes and the soft thump of a lantern drop.
// No audio files; everything is oscillators and filtered noise started on first input.
let ctx = null, engine = null, engineGain = null, windGain = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  engine = ctx.createOscillator();
  engine.type = 'sawtooth';
  engine.frequency.value = 62;
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass'; lowpass.frequency.value = 420;
  engineGain = ctx.createGain(); engineGain.gain.value = 0.0;
  engine.connect(lowpass).connect(engineGain).connect(ctx.destination);
  engine.start();

  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const wind = ctx.createBufferSource();
  wind.buffer = buffer; wind.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass'; band.frequency.value = 700; band.Q.value = 0.6;
  windGain = ctx.createGain(); windGain.gain.value = 0.0;
  wind.connect(band).connect(windGain).connect(ctx.destination);
  wind.start();
}

export function engineSound(throttle, speed, flying) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  engine.frequency.setTargetAtTime(48 + throttle * 74, t, 0.12);
  engineGain.gain.setTargetAtTime(flying ? 0.028 + throttle * 0.05 : 0, t, 0.2);
  windGain.gain.setTargetAtTime(flying ? Math.min(0.09, speed / 2600) : 0, t, 0.25);
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  ring: () => { tone(880, 0.35, 'sine', 0.16); tone(1318, 0.5, 'sine', 0.12); },
  drop: () => tone(520, 0.55, 'sine', 0.14, 180),
  delivered: () => { tone(659, 0.3, 'triangle', 0.16); tone(988, 0.55, 'triangle', 0.14); },
  bump: () => tone(90, 0.28, 'square', 0.18, 46),
  warn: () => tone(1175, 0.16, 'square', 0.06),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.6, 'triangle', 0.15), i * 150)),
  lose: () => tone(330, 1.1, 'triangle', 0.16, 110),
};

export function toggleMute() {
  muted = !muted;
  if (muted && ctx) { engineGain.gain.value = 0; windGain.gain.value = 0; }
  return muted;
}
