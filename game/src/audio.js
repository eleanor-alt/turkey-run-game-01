// Gobble Run — every sound is synthesized with WebAudio, no audio files.
// One job: the turkey's gobble, the jump, the pickups, the farmer's
// footsteps and the win/lose stings, all from oscillators.

export function createSoundBank() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (!ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
    gain.gain.setValueAtTime(volume || 0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noise(seconds, volume, lowpass) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const length = Math.floor(ac.sampleRate * seconds);
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 800;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(volume || 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter).connect(gain).connect(ac.destination);
    source.start(now);
  }

  // The turkey's own voice: two quick descending clucks.
  function gobble() {
    tone(520, 0.09, 'square', 0.12, 300);
    setTimeout(() => tone(460, 0.12, 'square', 0.12, 240), 90);
  }

  function jump() {
    tone(280, 0.18, 'sine', 0.14, 620);
  }

  function pickup() {
    tone(880, 0.08, 'triangle', 0.14);
    setTimeout(() => tone(1320, 0.12, 'triangle', 0.12), 70);
  }

  function stumble() {
    noise(0.18, 0.25, 500);
    tone(140, 0.25, 'sawtooth', 0.14, 70);
  }

  function hide() {
    noise(0.25, 0.1, 1200);
    tone(660, 0.1, 'sine', 0.08, 880);
  }

  function spotted() {
    tone(196, 0.12, 'square', 0.16, 180);
    setTimeout(() => tone(196, 0.12, 'square', 0.16, 180), 130);
  }

  // The oven's warning hiss when the turkey hops over a hot stove.
  function sizzle() {
    noise(0.35, 0.12, 3000);
  }

  // A heavy bootstep, called as the farmer gains ground.
  function footstep() {
    noise(0.09, 0.18, 300);
  }

  function caught() {
    const notes = [392, 311, 262, 196];
    notes.forEach((freq, i) => setTimeout(() => tone(freq, 0.28, 'sawtooth', 0.13), i * 170));
  }

  function escaped() {
    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((freq, i) => setTimeout(() => tone(freq, 0.22, 'triangle', 0.15), i * 120));
    setTimeout(gobble, 620);
  }

  // A soft autumn lope underneath the run: plucked notes on a pentatonic.
  const MELODY = [392, 440, 523, 587, 659, 587, 523, 440];
  function startMusic() {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (muted) return;
      const freq = MELODY[musicStep % MELODY.length];
      musicStep += 1;
      tone(freq, 0.22, 'triangle', 0.05);
      if (musicStep % 4 === 0) tone(freq / 2, 0.3, 'sine', 0.05);
    }, 300);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    unlock: ensure,
    gobble,
    jump,
    pickup,
    stumble,
    hide,
    sizzle,
    spotted,
    footstep,
    caught,
    escaped,
    startMusic,
    stopMusic,
    toggleMute() {
      muted = !muted;
      if (muted) stopMusic();
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
