// Lantern Clash — all sound is synthesized with WebAudio: no audio files, no network.
// Hit thumps, block clinks, whooshes, bells and a quiet lantern-grove bass loop.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = true;
    this.nextNoteTime = 0;
    this.noteIndex = 0;
  }

  /** Create the AudioContext on a user gesture; safe to call repeatedly. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.nextNoteTime = this.ctx.currentTime + 0.1;
  }

  setMuted(muted) {
    this.muted = muted;
  }

  /** A short burst of filtered noise, the body of every impact. */
  noiseBurst(at, duration, filterFreq, gain) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, at);
    amp.gain.exponentialRampToValueAtTime(0.001, at + duration);
    source.connect(filter).connect(amp).connect(ctx.destination);
    source.start(at);
    source.stop(at + duration);
  }

  /** A sine thump that drops in pitch, the low end of a hit. */
  thump(at, fromFreq, toFreq, duration, gain) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(fromFreq, at);
    osc.frequency.exponentialRampToValueAtTime(toFreq, at + duration);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, at);
    amp.gain.exponentialRampToValueAtTime(0.001, at + duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + duration);
  }

  /** A short metallic ping for a blocked hit. */
  ping(at, freq, duration, gain) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, at);
    amp.gain.exponentialRampToValueAtTime(0.001, at + duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + duration);
  }

  /** A two-note bell for round starts and the KO. */
  bell(at, freqs, gain) {
    if (!this.ctx || this.muted) return;
    freqs.forEach((freq, i) => {
      this.ping(at + i * 0.16, freq, 0.7, gain);
      this.ping(at + i * 0.16, freq * 2.01, 0.4, gain * 0.4);
    });
  }

  punch() {
    if (!this.ctx) return;
    const at = this.ctx.currentTime;
    this.noiseBurst(at, 0.09, 2400, 0.5);
    this.thump(at, 190, 70, 0.12, 0.55);
  }

  kick() {
    if (!this.ctx) return;
    const at = this.ctx.currentTime;
    this.noiseBurst(at, 0.13, 1500, 0.6);
    this.thump(at, 150, 45, 0.18, 0.7);
  }

  special() {
    if (!this.ctx) return;
    const at = this.ctx.currentTime;
    this.noiseBurst(at, 0.2, 900, 0.7);
    this.thump(at, 120, 35, 0.26, 0.8);
    this.ping(at + 0.02, 1180, 0.18, 0.18);
  }

  block() {
    if (!this.ctx) return;
    const at = this.ctx.currentTime;
    this.ping(at, 1560, 0.09, 0.35);
    this.noiseBurst(at, 0.05, 5200, 0.25);
  }

  whoosh() {
    if (!this.ctx) return;
    const at = this.ctx.currentTime;
    this.noiseBurst(at, 0.11, 3200, 0.16);
  }

  jump() {
    if (!this.ctx) return;
    const at = this.ctx.currentTime;
    this.thump(at, 220, 420, 0.09, 0.12);
  }

  ko() {
    if (!this.ctx) return;
    const at = this.ctx.currentTime;
    this.bell(at, [392, 262], 0.5);
    this.thump(at, 90, 30, 0.5, 0.8);
    this.noiseBurst(at, 0.4, 700, 0.5);
  }

  roundStart() {
    if (!this.ctx) return;
    this.bell(this.ctx.currentTime, [523, 784], 0.4);
  }

  // A slow pentatonic lantern-grove loop, scheduled a bar ahead so it never stutters.
  // Bass roots: A2, F2, C3, G2; a sparse plucked melody over the top.
  updateMusic() {
    if (!this.ctx || this.muted || !this.musicOn) return;
    const ctx = this.ctx;
    const roots = [110, 87.31, 130.81, 98];
    const melody = [440, 523.25, 659.25, 523.25, 587.33, 440, 392, 523.25];
    const beat = 0.42;
    while (this.nextNoteTime < ctx.currentTime + 0.5) {
      const bar = Math.floor(this.noteIndex / 8);
      const step = this.noteIndex % 8;
      const root = roots[bar % roots.length];
      if (step === 0) this.thump(this.nextNoteTime, root, root * 0.99, beat * 3.4, 0.16);
      if (step % 2 === 0) {
        const note = melody[(bar * 3 + step / 2) % melody.length];
        this.ping(this.nextNoteTime, note, 0.3, 0.07);
      }
      this.nextNoteTime += beat;
      this.noteIndex += 1;
    }
  }
}
