// Zero-dependency procedural Web Audio SFX engine for Orbit Scrap

export class SoundEngine {
  constructor(muted = false) {
    this.muted = muted;
    this.ctx = null;
    this.master = null;
    this.cutOsc = null;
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
      this.master.gain.value = this.muted ? 0 : 0.32;
      this.master.connect(this.ctx.destination);

      // Ambient station drone
      this.humOsc = this.ctx.createOscillator();
      this.humOsc.type = 'sawtooth';
      this.humOsc.frequency.value = 46;
      const humFilter = this.ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.value = 110;
      this.humGain = this.ctx.createGain();
      this.humGain.gain.value = 0.035;
      this.humOsc.connect(humFilter);
      humFilter.connect(this.humGain);
      this.humGain.connect(this.master);
      this.humOsc.start();

      // Continuous plasma cutter loop
      this.cutOsc = this.ctx.createOscillator();
      this.cutOsc.type = 'sawtooth';
      this.cutOsc.frequency.value = 160;
      const cutFilter = this.ctx.createBiquadFilter();
      cutFilter.type = 'bandpass';
      cutFilter.frequency.value = 920;
      cutFilter.Q.value = 1.6;
      this.cutGain = this.ctx.createGain();
      this.cutGain.gain.value = 0;
      this.cutOsc.connect(cutFilter);
      cutFilter.connect(this.cutGain);
      this.cutGain.connect(this.master);
      this.cutOsc.start();

      this.unlocked = true;
    } catch {
      this.unlocked = false;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.32, this.ctx.currentTime, 0.03);
    }
  }

  setCutterActive(active, heatRatio = 0, hitting = false) {
    if (!this.unlocked || !this.cutGain || !this.cutOsc) return;
    const now = this.ctx.currentTime;
    const targetGain = active ? (hitting ? 0.14 : 0.06) : 0;
    const targetFreq = hitting ? 185 + heatRatio * 140 : 120 + heatRatio * 70;
    this.cutGain.gain.setTargetAtTime(targetGain, now, 0.03);
    this.cutOsc.frequency.setTargetAtTime(targetFreq, now, 0.04);
  }

  tone(freqStart, freqEnd, duration = 0.14, type = 'triangle', volume = 0.18) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  cutSnap() {
    this.tone(540, 140, 0.12, 'sawtooth', 0.16);
    this.tone(860, 420, 0.08, 'triangle', 0.12);
  }

  deliver(isCombo = false, isRare = false) {
    if (isRare) {
      this.tone(523, 784, 0.16, 'triangle', 0.22);
      setTimeout(() => this.tone(784, 1046, 0.22, 'sine', 0.2), 75);
    } else if (isCombo) {
      this.tone(440, 660, 0.11, 'triangle', 0.18);
      setTimeout(() => this.tone(660, 880, 0.14, 'triangle', 0.14), 55);
    } else {
      this.tone(360, 620, 0.12, 'triangle', 0.16);
    }
  }

  hit() {
    this.tone(140, 48, 0.18, 'square', 0.22);
  }

  explosion() {
    this.tone(110, 28, 0.36, 'sawtooth', 0.28);
    this.tone(240, 55, 0.22, 'square', 0.14);
  }

  overheat() {
    this.tone(420, 190, 0.26, 'sawtooth', 0.18);
  }

  alarm() {
    this.tone(680, 620, 0.08, 'square', 0.08);
  }

  upgrade() {
    this.tone(392, 587, 0.12, 'triangle', 0.18);
    setTimeout(() => this.tone(587, 784, 0.16, 'sine', 0.18), 65);
  }

  extract() {
    this.tone(330, 440, 0.18, 'triangle', 0.2);
    setTimeout(() => this.tone(440, 554, 0.18, 'triangle', 0.2), 110);
    setTimeout(() => this.tone(554, 659, 0.30, 'sine', 0.24), 220);
  }

  click() {
    this.tone(620, 480, 0.04, 'triangle', 0.08);
  }
}
