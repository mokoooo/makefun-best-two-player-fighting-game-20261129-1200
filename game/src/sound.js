// Tiny synthesised sound effects: no audio files, no network, nothing to load. Everything
// is an oscillator or a short burst of filtered noise through one quiet master gain.
// The AudioContext is created lazily on the first user gesture (browsers block audio
// before one) and every call is guarded, so sound can never break the game.
export function createSound() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.15;
      master.connect(ctx.destination);
    } catch {
      return null;
    }
    return ctx;
  }

  function blip(freq, endFreq, dur, type, vol) {
    const c = ctx;
    if (!c || !master) return;
    try {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 1), c.currentTime + dur);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(c.currentTime + dur + 0.02);
    } catch {
      // Sound is garnish: a failed blip is swallowed, never thrown.
    }
  }

  function noiseBurst(dur, vol, cutoff) {
    const c = ctx;
    if (!c || !master) return;
    try {
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buffer = c.createBuffer(1, len, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buffer;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();
    } catch {
      // See blip.
    }
  }

  return {
    /** Call on any user gesture; creating the context early would be blocked. */
    unlock() { ensure(); },
    /** 'none' before the first gesture, otherwise the AudioContext state. */
    state() { return ctx ? ctx.state : 'none'; },
    click() {
      if (!ensure()) return;
      blip(660, 660, 0.05, 'sine', 0.4);
    },
    /** A clean hit: a meaty thump. */
    hit() {
      if (!ensure()) return;
      blip(160, 60, 0.12, 'square', 0.6);
      noiseBurst(0.09, 0.7, 900);
    },
    /** A blocked hit: a bright metallic tick. */
    block() {
      if (!ensure()) return;
      blip(1200, 900, 0.06, 'triangle', 0.5);
      noiseBurst(0.04, 0.3, 3000);
    },
    /** A KO: a low boom. */
    ko() {
      if (!ensure()) return;
      blip(90, 30, 0.5, 'sine', 0.9);
      noiseBurst(0.35, 0.8, 400);
    },
    /** An ember bolt leaving the hand: a rising whoosh. */
    whoosh() {
      if (!ensure()) return;
      blip(300, 900, 0.12, 'sawtooth', 0.25);
    },
    /** A jump: a short rising blip. */
    jump() {
      if (!ensure()) return;
      blip(220, 420, 0.08, 'sine', 0.3);
    },
  };
}
