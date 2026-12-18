// Synthesised garden sounds: koto-ish plucks, paper rustle, a wooden knock
// for the clash. No audio files, no network. Starts on first user gesture.
let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function pluck(freq, t, dur = 0.5, gain = 0.16, type = 'triangle') {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * 0.985, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

function rustle(t, dur = 0.18, gain = 0.05) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.7;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
}

const PENTA = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

export const sfx = {
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  play(suit) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    rustle(t);
    const base = { sun: 4, rain: 1, wind: 5, stone: 0 }[suit] ?? 2;
    pluck(PENTA[base], t + 0.03);
    pluck(PENTA[base + 2], t + 0.12, 0.4, 0.1);
  },
  prune() { if (!muted && ensure()) { rustle(ctx.currentTime, 0.12, 0.08); pluck(196, ctx.currentTime + 0.02, 0.3, 0.1, 'sine'); } },
  clash(won) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    pluck(98, t, 0.7, 0.22, 'sine');           // wooden knock
    pluck(147, t + 0.02, 0.5, 0.12, 'sine');
    if (won) PENTA.slice(3, 7).forEach((f, i) => pluck(f, t + 0.15 + i * 0.09, 0.6, 0.12));
    else [392, 329.63, 293.66].forEach((f, i) => pluck(f, t + 0.15 + i * 0.11, 0.6, 0.1));
  },
  hurt() { if (!muted && ensure()) pluck(174.61, ctx.currentTime, 0.45, 0.14, 'sawtooth'); },
  win() {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    [0, 2, 4, 5, 7].forEach((n, i) => pluck(PENTA[n], t + i * 0.13, 0.9, 0.15));
    rustle(t + 0.2, 0.5, 0.03);
  },
  lose() {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    [4, 3, 1, 0].forEach((n, i) => pluck(PENTA[n] / 2, t + i * 0.2, 1.0, 0.13, 'sine'));
  },
  click() { if (!muted && ensure()) pluck(659.25, ctx.currentTime, 0.18, 0.07); },
};
