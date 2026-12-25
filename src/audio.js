// ORBIT SCRAP v2.0 — Procedural Web Audio SFX Engine (Noise-Synthesized Plasma, Impacts, EMP, Combo Scale)

export class SoundEngine {
  constructor(muted = false) {
    this.muted = muted;
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.cutOsc = null;
    this.cutNoise = null;
    this.cutFilter = null;
    this.cutGain = null;
    this.humOsc = null;
    this.humGain = null;
    this.unlocked = false;
  }

  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.34;
      this.master.connect(this.ctx.destination);

      // Build reusable 2-second white noise buffer for plasma hiss, explosions & metallic shear
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr * 2, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;

      // Subtle deep space station hum
      this.humOsc = this.ctx.createOscillator();
      this.humOsc.type = 'sawtooth';
      this.humOsc.frequency.value = 44;
      const humFilter = this.ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.value = 95;
      this.humGain = this.ctx.createGain();
      this.humGain.gain.value = 0.032;
      this.humOsc.connect(humFilter);
      humFilter.connect(this.humGain);
      this.humGain.connect(this.master);
      this.humOsc.start();

      // Continuous plasma cutter loop (oscillator + filtered noise hiss)
      this.cutGain = this.ctx.createGain();
      this.cutGain.gain.value = 0;
      this.cutGain.connect(this.master);

      this.cutFilter = this.ctx.createBiquadFilter();
      this.cutFilter.type = 'bandpass';
      this.cutFilter.frequency.value = 1100;
      this.cutFilter.Q.value = 1.4;
      this.cutFilter.connect(this.cutGain);

      this.cutOsc = this.ctx.createOscillator();
      this.cutOsc.type = 'sawtooth';
      this.cutOsc.frequency.value = 155;
      const oscMix = this.ctx.createGain();
      oscMix.gain.value = 0.45;
      this.cutOsc.connect(oscMix);
      oscMix.connect(this.cutFilter);
      this.cutOsc.start();

      this.cutNoise = this.ctx.createBufferSource();
      this.cutNoise.buffer = this.noiseBuffer;
      this.cutNoise.loop = true;
      const noiseMix = this.ctx.createGain();
      noiseMix.gain.value = 0.72;
      this.cutNoise.connect(noiseMix);
      noiseMix.connect(this.cutFilter);
      this.cutNoise.start();

      this.unlocked = true;
    } catch {
      this.unlocked = false;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.34, this.ctx.currentTime, 0.03);
    }
  }

  setCutterActive(active, heatRatio = 0, hitting = false) {
    if (!this.unlocked || !this.cutGain || !this.cutOsc || !this.cutFilter) return;
    const now = this.ctx.currentTime;
    const targetGain = active ? (hitting ? 0.19 : 0.075) : 0;
    const targetFreq = hitting ? 195 + heatRatio * 170 : 120 + heatRatio * 75;
    const filterFreq = hitting ? 1650 + heatRatio * 1400 : 880 + heatRatio * 450;
    this.cutGain.gain.setTargetAtTime(targetGain, now, 0.025);
    this.cutOsc.frequency.setTargetAtTime(targetFreq, now, 0.035);
    this.cutFilter.frequency.setTargetAtTime(filterFreq, now, 0.035);
  }

  tone(freqStart, freqEnd, duration = 0.14, type = 'triangle', volume = 0.18, delay = 0) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(22, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noiseBurst(duration = 0.18, filterFreq = 800, filterType = 'lowpass', volume = 0.22) {
    if (!this.unlocked || this.muted || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, filterFreq * 0.25), now + duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now, Math.random() * 1.2, duration + 0.02);
  }

  cutSnap() {
    this.tone(580, 120, 0.12, 'sawtooth', 0.15);
    this.tone(980, 440, 0.08, 'triangle', 0.11);
    this.noiseBurst(0.11, 2400, 'bandpass', 0.16);
  }

  armorBreach() {
    this.tone(180, 42, 0.26, 'sawtooth', 0.26);
    this.tone(420, 190, 0.18, 'square', 0.14);
    this.noiseBurst(0.24, 1500, 'lowpass', 0.28);
  }

  kineticThrow() {
    this.tone(180, 560, 0.13, 'sine', 0.2);
    this.noiseBurst(0.12, 1800, 'bandpass', 0.14);
  }

  kineticSlam() {
    this.tone(240, 52, 0.22, 'square', 0.28);
    this.tone(720, 290, 0.12, 'triangle', 0.16);
    this.noiseBurst(0.22, 1400, 'lowpass', 0.26);
  }

  empPulse() {
    this.tone(920, 58, 0.42, 'sine', 0.28);
    this.tone(1480, 210, 0.32, 'triangle', 0.16);
    this.noiseBurst(0.32, 2800, 'bandpass', 0.22);
  }

  deliver(combo = 1, isRare = false, isThrown = false) {
    // Pentatonic ascending scale with combo
    const scale = [330, 370, 440, 494, 554, 659, 740, 880];
    const base = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
    this.tone(base, base * 1.25, 0.12, 'triangle', 0.18);
    if (isRare || isThrown) {
      this.tone(base * 1.25, base * 1.5, 0.16, 'sine', 0.2, 0.06);
      if (isRare) this.tone(base * 1.5, base * 2, 0.2, 'sine', 0.18, 0.12);
    }
  }

  turretShot() {
    this.tone(720, 210, 0.11, 'sawtooth', 0.12);
  }

  hit() {
    this.tone(135, 44, 0.18, 'square', 0.24);
    this.noiseBurst(0.14, 900, 'lowpass', 0.22);
  }

  explosion() {
    this.tone(105, 24, 0.4, 'sawtooth', 0.3);
    this.noiseBurst(0.42, 720, 'lowpass', 0.34);
  }

  overheat() {
    this.tone(440, 175, 0.28, 'sawtooth', 0.18);
    this.noiseBurst(0.24, 2200, 'highpass', 0.14);
  }

  alarm() {
    this.tone(740, 640, 0.08, 'square', 0.08);
  }

  greedBeat() {
    this.tone(76, 48, 0.12, 'sine', 0.11);
  }

  upgrade() {
    this.tone(392, 587, 0.12, 'triangle', 0.18);
    this.tone(587, 784, 0.18, 'sine', 0.18, 0.065);
  }

  extract() {
    this.tone(330, 440, 0.18, 'triangle', 0.2);
    this.tone(440, 554, 0.18, 'triangle', 0.2, 0.11);
    this.tone(554, 659, 0.3, 'sine', 0.24, 0.22);
  }

  click() {
    this.tone(620, 480, 0.04, 'triangle', 0.08);
  }
}
