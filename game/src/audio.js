// Tiny WebAudio synth: no audio files, every sound is two oscillators and an envelope.
let ctx = null, muted = false;
export const toggleMute = () => (muted = !muted);
export const isMuted = () => muted;

function tone(freq, dur = 0.15, type = "sine", gain = 0.12, slide = 0, delay = 0) {
  if (muted) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* audio is decoration; never break the game for it */ }
}

export const sfx = {
  draw:   () => tone(660, 0.08, "triangle", 0.05, 220),
  play:   () => { tone(392, 0.12, "triangle", 0.1); tone(587, 0.16, "triangle", 0.1, 0, 0.07); },
  summon: () => tone(262, 0.2, "sine", 0.12, 262),
  hit:    () => tone(140, 0.14, "square", 0.07, -70),
  face:   () => { tone(98, 0.3, "sawtooth", 0.1, -40); tone(196, 0.2, "square", 0.06, -60, 0.03); },
  death:  () => tone(440, 0.35, "triangle", 0.09, -330),
  heal:   () => { tone(523, 0.14, "sine", 0.08); tone(784, 0.2, "sine", 0.08, 0, 0.09); },
  turn:   () => tone(494, 0.1, "triangle", 0.06, 124),
  win:    () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, "triangle", 0.11, 0, i * 0.13)),
  lose:   () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, "triangle", 0.1, 0, i * 0.16)),
};
