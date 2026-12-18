// Feel: drifting embers on canvas, damage floaters, and a tiny synth
// for card snaps, clashes and the win flourish. No audio files needed.

export function startEmbers(canvas) {
  const ctx = canvas.getContext("2d");
  let w, h;
  const resize = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; };
  resize();
  addEventListener("resize", resize);
  const motes = Array.from({ length: 70 }, () => ({
    x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.7,
    vy: 0.00025 + Math.random() * 0.0007, sway: Math.random() * 6.28,
    hue: 28 + Math.random() * 22,
  }));
  (function tick(t) {
    ctx.clearRect(0, 0, w, h);
    for (const m of motes) {
      m.y -= m.vy;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      const x = (m.x + Math.sin(t / 1600 + m.sway) * 0.008) * w;
      const glow = ctx.createRadialGradient(x, m.y * h, 0, x, m.y * h, m.r * 4);
      glow.addColorStop(0, `hsla(${m.hue}, 95%, 68%, .55)`);
      glow.addColorStop(1, "hsla(30, 95%, 55%, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, m.y * h, m.r * 4, 0, 6.29); ctx.fill();
    }
    requestAnimationFrame(tick);
  })(0);
}

export function floater(text, x, y, kind = "") {
  const el = document.createElement("div");
  el.className = `floater ${kind}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  document.body.append(el);
  setTimeout(() => el.remove(), 1300);
}

let audio = null;
let muted = false;
export function toggleMute() { muted = !muted; return muted; }

function tone(freq, at, dur, type = "sine", gain = 0.12) {
  if (muted) return;
  audio ??= new (window.AudioContext || window.webkitAudioContext)();
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audio.currentTime + at);
  amp.gain.setValueAtTime(gain, audio.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + at + dur);
  osc.connect(amp).connect(audio.destination);
  osc.start(audio.currentTime + at);
  osc.stop(audio.currentTime + at + dur + 0.02);
}

export const sfx = {
  pick: () => tone(660, 0, 0.09, "triangle", 0.07),
  play: () => { tone(220, 0, 0.12, "triangle", 0.14); tone(440, 0.05, 0.14, "sine", 0.1); },
  foePlay: () => tone(180, 0, 0.14, "triangle", 0.11),
  clash: () => { tone(96, 0, 0.28, "sawtooth", 0.1); tone(144, 0.03, 0.22, "square", 0.05); },
  hurt: () => tone(140, 0, 0.25, "sawtooth", 0.09),
  heal: () => { tone(523, 0, 0.18, "sine", 0.09); tone(784, 0.1, 0.22, "sine", 0.09); },
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.13, 0.42, "triangle", 0.13)),
  loss: () => [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.18, 0.45, "triangle", 0.11)),
};
