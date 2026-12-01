// LAST HARVEST — tiny WebAudio synth: no audio files, every sound is
// generated. Created lazily on the first user gesture (browsers require it).
export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const t = ac.currentTime + when;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(dur, gain = 0.08) {
    const ac = ensure();
    if (!ac || muted) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const g = ac.createGain();
    g.gain.value = gain;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start();
  }

  return {
    setMuted(value) {
      muted = value;
    },
    play(name) {
      if (muted) return;
      if (name === 'plant') tone(320, 0.12, 'triangle', 0.1);
      else if (name === 'water') noise(0.35, 0.09);
      else if (name === 'harvest') { tone(660, 0.1, 'sine', 0.12); tone(880, 0.14, 'sine', 0.12, 0.08); }
      else if (name === 'coin') { tone(990, 0.08, 'square', 0.05); tone(1320, 0.12, 'square', 0.05, 0.07); }
      else if (name === 'clear') tone(220, 0.1, 'sawtooth', 0.05);
      else if (name === 'day') { tone(523, 0.12, 'triangle', 0.1); tone(659, 0.12, 'triangle', 0.1, 0.1); tone(784, 0.2, 'triangle', 0.1, 0.2); }
    },
  };
}
