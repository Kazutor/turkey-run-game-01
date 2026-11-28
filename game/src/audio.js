// All sound is synthesised live with WebAudio: no audio files, no network.
// A gobble, a jump boing, a coin blip, a hit thud, a stage fanfare and a tiny
// bass-line loop for the run. Nothing starts until the first user gesture, so
// screenshot staging (which never gestures) stays silent.

function makeContext() {
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return null;
    return new Ctx();
  } catch {
    return null;
  }
}

export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;
  // A short autumn bass line, one note per step, looped while running.
  const BASS = [110, 0, 130.8, 0, 98, 0, 123.5, 146.8];

  function ensure() {
    if (!ctx) ctx = makeContext();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      amp.gain.setValueAtTime(gain, t0);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(amp).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopMusic();
      return muted;
    },
    get muted() {
      return muted;
    },
    gobble() {
      // Three quick descending "gob-bob-bob" blips.
      tone(620, 0.09, 'square', 0.12, 0, 420);
      tone(520, 0.09, 'square', 0.12, 0.1, 360);
      tone(440, 0.14, 'square', 0.12, 0.2, 300);
    },
    jump() {
      tone(280, 0.18, 'sine', 0.14, 0, 640);
    },
    slide() {
      tone(500, 0.12, 'sawtooth', 0.05, 0, 220);
    },
    coin(golden) {
      tone(golden ? 1320 : 990, 0.09, 'sine', 0.12);
      tone(golden ? 1760 : 1320, 0.14, 'sine', 0.1, 0.07);
    },
    hit() {
      tone(160, 0.25, 'sawtooth', 0.18, 0, 60);
      tone(90, 0.3, 'square', 0.12, 0.02, 45);
    },
    dash() {
      tone(300, 0.2, 'sine', 0.08, 0, 900);
    },
    bark() {
      // v2: Rex — two sharp barks.
      tone(320, 0.08, 'square', 0.14, 0, 180);
      tone(300, 0.1, 'square', 0.14, 0.12, 160);
    },
    shield() {
      // v2: a bright little arpeggio when the feather saves Pip.
      [880, 1174, 1568].forEach((f, i) => tone(f, 0.16, 'sine', 0.12, i * 0.07));
    },
    chili() {
      // v2: a rising whoosh as the chilli kicks in.
      tone(220, 0.3, 'sawtooth', 0.1, 0, 880);
    },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.11));
    },
    caught() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.14, i * 0.16));
    },
    startMusic() {
      if (musicTimer !== null || !ensure() || muted) return;
      musicStep = 0;
      musicTimer = window.setInterval(() => {
        if (muted) return;
        const note = BASS[musicStep % BASS.length];
        if (note > 0) tone(note, 0.22, 'triangle', 0.05);
        musicStep += 1;
      }, 190);
    },
    stopMusic() {
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
