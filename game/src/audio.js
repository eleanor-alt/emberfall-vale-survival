// Emberfall Vale — all sound is synthesized with WebAudio. No audio files
// are shipped; every effect is a few oscillators shaped in code.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;

  function ensure() {
    if (!ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    const ac = ensure();
    if (!ac || muted) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const gain = ac.createGain();
    gain.gain.value = vol || 0.15;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  }

  const sfx = {
    chop() { noise(0.09, 0.22, 900); tone(180, 0.08, 'triangle', 0.1, 90); },
    pickup() { tone(660, 0.09, 'sine', 0.12, 990); },
    eat() { tone(420, 0.12, 'sine', 0.12, 300); tone(560, 0.1, 'sine', 0.08, 700); },
    hurt() { tone(140, 0.22, 'sawtooth', 0.14, 70); noise(0.15, 0.12, 500); },
    wolfDie() { tone(320, 0.3, 'square', 0.08, 60); },
    craft() { tone(520, 0.1, 'triangle', 0.12); setTimeout(() => tone(780, 0.14, 'triangle', 0.12), 90); },
    dawn() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.09), i * 120)); },
    night() { [392, 311, 233].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sine', 0.08), i * 140)); },
    gameOver() { [330, 262, 196, 131].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.1), i * 180)); },
    click() { tone(880, 0.05, 'sine', 0.07); },
  };

  // A slow two-note ambient pad that drifts while the game runs.
  const NOTES_DAY = [262, 330, 392, 494];
  const NOTES_NIGHT = [220, 262, 311, 370];
  function startMusic(isNightFn) {
    if (musicTimer) return;
    let step = 0;
    musicTimer = setInterval(() => {
      if (muted) return;
      const notes = isNightFn() ? NOTES_NIGHT : NOTES_DAY;
      const f = notes[step % notes.length];
      step += 1;
      tone(f, 1.6, 'sine', 0.035);
      if (step % 4 === 0) tone(f / 2, 2.2, 'sine', 0.025);
    }, 1400);
  }

  return {
    sfx,
    startMusic,
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
  };
}
