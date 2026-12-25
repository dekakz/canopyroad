// WebAudio synth, no assets: birdsong over the canopy, creaking wood when a
// branch-bridge grows, a chime for tasks, wind for the glider. Everything
// is created lazily on the first user gesture; silent in screenshots.

export function makeAudio() {
  let ctx = null, master = null, birdTimer = 0;
  const ensure = () => {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.16; master.connect(ctx.destination);
      return true;
    } catch { return false; }
  };
  const tone = (freq, dur, type = 'sine', vol = 0.5, slideTo = null, delay = 0) => {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  };
  const noise = (dur, vol, freq, delay = 0) => {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  };
  return {
    unlock() { ensure(); },
    update(dt, raining) {
      if (!ctx) return;
      birdTimer -= dt;
      if (birdTimer <= 0) {
        birdTimer = raining ? 4 + Math.random() * 5 : 1.2 + Math.random() * 3;
        const base = 2200 + Math.random() * 1600;
        tone(base, 0.14, 'sine', 0.10, base * 1.35);
        tone(base * 1.2, 0.11, 'sine', 0.08, base * 0.9, 0.16);
        if (Math.random() < 0.5) tone(base * 1.5, 0.09, 'sine', 0.06, base * 1.1, 0.3);
      }
      if (raining && Math.random() < dt * 2) noise(0.5, 0.05, 900);
    },
    grow() { // creaking, stretching wood, then leaves unfurling
      tone(90, 0.9, 'sawtooth', 0.16, 55);
      tone(140, 0.7, 'triangle', 0.14, 210, 0.15);
      noise(0.8, 0.12, 500, 0.1);
      tone(660, 0.4, 'sine', 0.12, 990, 0.55);
      tone(990, 0.5, 'sine', 0.10, 1320, 0.75);
    },
    chime() { tone(880, 0.35, 'sine', 0.16); tone(1174, 0.45, 'sine', 0.14, null, 0.12); tone(1568, 0.6, 'sine', 0.10, null, 0.24); },
    pickup() { tone(520, 0.18, 'triangle', 0.16, 780); },
    discover() { tone(587, 0.3, 'sine', 0.14); tone(880, 0.5, 'sine', 0.14, null, 0.14); },
    cart() { noise(0.25, 0.14, 300); tone(180, 0.2, 'triangle', 0.12, 140); },
    lift() { tone(300, 1.1, 'sine', 0.10, 720); noise(0.9, 0.05, 1200, 0.1); },
    glide() { noise(0.9, 0.16, 1600); tone(740, 0.6, 'sine', 0.05, 520); },
    land() { noise(0.18, 0.12, 400); },
    denied() { tone(220, 0.22, 'square', 0.05, 180); },
  };
}
