// Starlight Survey — all sound is synthesised with WebAudio, no audio files.
// Short oscillator envelopes: thrust hum, scan ticks, discovery chime, hull
// thud, survey-complete fanfare. Created lazily on the first user gesture so
// autoplay rules never block the game.
export function createAudio() {
  const audio = { ctx: null, muted: false, thrustNodes: null };

  function ensure() {
    if (!audio.ctx) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        audio.ctx = new Ctor();
      } catch {
        audio.ctx = null;
      }
    }
    if (audio.ctx && audio.ctx.state === 'suspended') void audio.ctx.resume();
    return audio.ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (audio.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { audio.muted = !audio.muted; return audio.muted; },
    get muted() { return audio.muted; },
    blip() { tone(660, 0.08, 'square', 0.05); },
    scanTick(progress) { tone(440 + progress * 520, 0.05, 'sine', 0.045); },
    discover() {
      tone(523.25, 0.16, 'sine', 0.09);
      setTimeout(() => tone(659.25, 0.16, 'sine', 0.09), 90);
      setTimeout(() => tone(783.99, 0.3, 'sine', 0.1), 180);
    },
    thud() { tone(110, 0.22, 'sawtooth', 0.14, 55); },
    refuel() { tone(392, 0.1, 'sine', 0.05); },
    fanfare() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        setTimeout(() => tone(f, 0.34, 'triangle', 0.1), i * 130));
    },
    fail() {
      tone(220, 0.5, 'sawtooth', 0.1, 110);
      setTimeout(() => tone(165, 0.6, 'sawtooth', 0.09, 82), 200);
    },
    thrustStart() {
      if (audio.muted) return;
      const ctx = ensure();
      if (!ctx || audio.thrustNodes) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(68, ctx.currentTime);
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, ctx.currentTime);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start();
      audio.thrustNodes = { osc, gain };
    },
    thrustStop() {
      if (!audio.thrustNodes) return;
      const { osc, gain } = audio.thrustNodes;
      audio.thrustNodes = null;
      try {
        gain.gain.setTargetAtTime(0.0001, audio.ctx.currentTime, 0.05);
        osc.stop(audio.ctx.currentTime + 0.2);
      } catch { /* already stopped */ }
    },
  };
}
