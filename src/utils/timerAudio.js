// Web Audio API beeps — no external files needed, works on all devices

let audioCtx = null;

function getCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function beep({ freq = 880, duration = 0.15, volume = 0.6, type = 'sine' }) {
  try {
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  } catch {}
}

export function countdownBeep() {
  // Short tick — used for 5,4,3,2,1 countdown
  beep({ freq: 660, duration: 0.12, volume: 0.5, type: 'sine' });
}

export function finalBeep() {
  // Loud triple beep — rest is over!
  beep({ freq: 1047, duration: 0.2, volume: 1.0, type: 'square' });
  setTimeout(() => beep({ freq: 1175, duration: 0.2, volume: 1.0, type: 'square' }), 220);
  setTimeout(() => beep({ freq: 1319, duration: 0.4, volume: 1.0, type: 'square' }), 440);
}

export function startBeep() {
  // Soft beep when timer starts
  beep({ freq: 523, duration: 0.1, volume: 0.4, type: 'sine' });
}

// Unlock audio context on first user interaction (iOS requirement)
export function unlockAudio() {
  try {
    const ctx = getCtx();
    if (ctx.state === 'suspended') ctx.resume();
  } catch {}
}
