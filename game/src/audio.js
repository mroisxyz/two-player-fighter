// audio.js — every sound is synthesised on the fly; no files, no network.
// Revision 1: the noise buffer is filled by a linear congruential generator,
// avoiding Math.random while keeping impact sounds crisp.
// Revision 2: audio is created on the first key or pointer event, respecting
// browser autoplay rules without any user-facing setup screen.
(function (NS) {
  'use strict';

  let ac = null;
  let master = null;
  let noiseBuffer = null;
  let muted = false;

  function unlockAudio() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume();
      return;
    }
    const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctor) return;
    try {
      ac = new Ctor();
      master = ac.createGain();
      master.gain.value = 0.22;
      master.connect(ac.destination);
      noiseBuffer = ac.createBuffer(1, 22050, 22050);
      const data = noiseBuffer.getChannelData(0);
      let seed = 0x2f6e2b1;
      for (let i = 0; i < data.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        data[i] = (seed / 2147483648) - 1;
      }
    } catch (err) {
      ac = null;
    }
  }

  function tone(freq, endFreq, duration, type, volume, delay) {
    if (!ac || muted) return;
    const at = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), at + duration);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(at);
    osc.stop(at + duration + 0.02);
  }

  function noise(duration, volume, cutoff, delay) {
    if (!ac || muted || !noiseBuffer) return;
    const at = ac.currentTime + (delay || 0);
    const src = ac.createBufferSource();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();
    src.buffer = noiseBuffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.3), at + duration);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(at);
    src.stop(at + duration + 0.02);
  }

  function play(name) {
    if (name === 'jab') { tone(680, 380, 0.09, 'square', 0.2); noise(0.06, 0.1, 2600); }
    else if (name === 'heavy') { tone(240, 80, 0.2, 'sawtooth', 0.3); noise(0.16, 0.24, 1400); }
    else if (name === 'sweep') { noise(0.2, 0.2, 1800); tone(180, 90, 0.14, 'triangle', 0.14); }
    else if (name === 'projectile' || name === 'Digit4' || name === 'KeyR') { tone(920, 260, 0.22, 'sine', 0.22); }
    else if (name === 'dash') { noise(0.12, 0.16, 4200); tone(420, 900, 0.1, 'sine', 0.12); }
    else if (name === 'special') {
      tone(150, 60, 0.5, 'sawtooth', 0.32);
      tone(440, 880, 0.42, 'square', 0.16, 0.04);
      tone(660, 1320, 0.38, 'sine', 0.14, 0.08);
      noise(0.4, 0.3, 3000);
    } else if (name === 'hit') { tone(190, 70, 0.14, 'square', 0.3); noise(0.12, 0.28, 2000); }
    else if (name === 'block') { tone(1200, 700, 0.1, 'triangle', 0.18); noise(0.07, 0.12, 5000); }
    else if (name === 'jump') { tone(320, 620, 0.1, 'sine', 0.12); }
    else if (name === 'start') { tone(440, 440, 0.12, 'square', 0.16); tone(660, 660, 0.12, 'square', 0.16, 0.13); tone(880, 880, 0.22, 'square', 0.18, 0.26); }
    else if (name === 'ko') { tone(420, 55, 0.7, 'sawtooth', 0.34); noise(0.5, 0.3, 1100); }
    else if (name === 'win') { tone(523, 523, 0.3, 'square', 0.2); tone(659, 659, 0.3, 'square', 0.2, 0.18); tone(784, 784, 0.45, 'square', 0.22, 0.36); }
    else { tone(560, 720, 0.07, 'sine', 0.12); }
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.22;
  }

  NS.audio = { unlock: unlockAudio, play: play, toggleMute: toggleMute };
})(globalThis.NEON = globalThis.NEON || {});
