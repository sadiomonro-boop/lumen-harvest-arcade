// audio.js — all sound is synthesised with WebAudio, no audio files.
// The context is created lazily on the first user gesture so the game
// stays silent (and error-free) until the player interacts.

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    master: null,
  };
  audio.ensure = function ensure() {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      audio.ctx = new Ctor();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.16;
      audio.master.connect(audio.ctx.destination);
    } catch (err) {
      audio.ctx = null;
    }
  };
  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.16;
    return audio.muted;
  };
  audio.tone = function tone(freqStart, freqEnd, duration, type, volume, delay) {
    if (!audio.ctx || audio.muted) return;
    const startAt = audio.ctx.currentTime + (delay || 0);
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freqStart, startAt);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startAt + duration);
    gain.gain.setValueAtTime(volume || 0.5, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(startAt);
    osc.stop(startAt + duration + 0.02);
  };
  audio.shoot = function shoot() {
    audio.tone(720, 240, 0.09, 'square', 0.2);
  };
  audio.kill = function kill(combo) {
    // Kill zap rises in pitch with the combo, so a hot streak sounds hot.
    const base = 520 + Math.min(8, combo || 0) * 45;
    audio.tone(base, base * 0.5, 0.1, 'square', 0.3);
    audio.tone(base * 1.5, base * 0.75, 0.08, 'sine', 0.2, 0.03);
  };
  audio.hit = function hit() {
    audio.tone(190, 60, 0.16, 'sawtooth', 0.4);
    audio.tone(90, 40, 0.2, 'triangle', 0.35, 0.02);
  };
  audio.pickup = function pickup() {
    audio.tone(880, 880, 0.07, 'sine', 0.35);
    audio.tone(1320, 1320, 0.1, 'sine', 0.3, 0.07);
  };
  audio.powerup = function powerup() {
    audio.tone(523, 523, 0.09, 'triangle', 0.4);
    audio.tone(659, 659, 0.09, 'triangle', 0.4, 0.08);
    audio.tone(784, 1046, 0.16, 'triangle', 0.4, 0.16);
  };
  audio.hurt = function hurt() {
    audio.tone(320, 55, 0.35, 'sawtooth', 0.5);
  };
  audio.waveHorn = function waveHorn() {
    audio.tone(196, 392, 0.3, 'triangle', 0.4);
    audio.tone(294, 587, 0.3, 'triangle', 0.3, 0.12);
  };
  audio.gameOver = function gameOver() {
    audio.tone(392, 392, 0.22, 'triangle', 0.4);
    audio.tone(311, 311, 0.22, 'triangle', 0.4, 0.2);
    audio.tone(233, 116, 0.5, 'triangle', 0.45, 0.4);
  };
  return audio;
}
