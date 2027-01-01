import type { WeaponId } from './types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private masterVolume = 0.85;
  private engineOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenPhase = 0;
  private firecrackerTimer = 0.25;
  private lastGear = 1;
  private shiftDip = 0;

  public unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.createNoiseBuffer();
        this.setupLoops();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        const res = this.ctx.resume();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // ignore autoplay block
          });
        }
      }
    } catch {
      // Ignore audio initialization failures so gameplay launch is never blocked
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.stopTransitAnnouncement();
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    if (this.sirenGain && this.ctx) {
      this.sirenGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMasterVolume(vol: number): void {
    this.masterVolume = Math.min(1, Math.max(0, vol));
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private setupLoops(): void {
    if (!this.ctx) return;
    // Engine hum loop
    const engOsc = this.ctx.createOscillator();
    const engFilter = this.ctx.createBiquadFilter();
    const engGain = this.ctx.createGain();
    engOsc.type = 'sawtooth';
    engOsc.frequency.value = 55;
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 210;
    engGain.gain.value = 0;
    engOsc.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(this.ctx.destination);
    engOsc.start();
    this.engineOsc = engOsc;
    this.engineFilter = engFilter;
    this.engineGain = engGain;

    // Police siren loop
    const sirOsc = this.ctx.createOscillator();
    const sirFilter = this.ctx.createBiquadFilter();
    const sirGain = this.ctx.createGain();
    sirOsc.type = 'triangle';
    sirOsc.frequency.value = 660;
    sirFilter.type = 'bandpass';
    sirFilter.frequency.value = 950;
    sirFilter.Q.value = 2.0;
    sirGain.gain.value = 0;
    sirOsc.connect(sirFilter);
    sirFilter.connect(sirGain);
    sirGain.connect(this.ctx.destination);
    sirOsc.start();
    this.sirenOsc = sirOsc;
    this.sirenGain = sirGain;
  }

  public updateContinuous(
    dt: number,
    inVehicle: boolean,
    speedRatio: number,
    sirenIntensity: number,
    radioPlaying = true,
    ambientActive = false,
    gear = 1,
    throttleAmt = 0,
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const mv = this.masterVolume;

    if (this.engineOsc && this.engineGain) {
      if (this.muted || !inVehicle || mv <= 0.005) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      } else {
        // Subtle automatic gear-shift RPM dip for silky highway acceleration
        if (gear !== this.lastGear && speedRatio > 0.08) {
          this.shiftDip = 0.24;
          this.lastGear = gear;
        }
        this.shiftDip = Math.max(0, this.shiftDip - dt * 1.4);

        const clamped = Math.min(1.4, Math.max(0, speedRatio));
        const gearSpan = Math.max(1, gear);
        const gearMinSpeed = (gearSpan - 1) * 0.16;
        const rpmInGear = Math.min(1, Math.max(0.12, (clamped - gearMinSpeed) / 0.24));
        const baseFreq = 46 + rpmInGear * 86 + clamped * 34 - this.shiftDip * 26;
        // Soften vehicle engine hum when radio is not playing so background firecrackers sit over it
        const engineScale = radioPlaying ? 1.0 : 0.42;
        const loadBoost = 0.85 + Math.abs(throttleAmt) * 0.28 - this.shiftDip * 0.35;

        this.engineOsc.frequency.setTargetAtTime(Math.max(42, baseFreq), now, 0.07);
        if (this.engineFilter) {
          this.engineFilter.frequency.setTargetAtTime(165 + rpmInGear * 240 + Math.abs(throttleAmt) * 90, now, 0.08);
        }
        this.engineGain.gain.setTargetAtTime((0.032 + rpmInGear * 0.032) * engineScale * loadBoost * mv, now, 0.12);
      }
    }

    if (this.sirenOsc && this.sirenGain) {
      if (this.muted || sirenIntensity <= 0.02 || mv <= 0.005) {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.12);
      } else {
        this.sirenPhase += dt * 4.2;
        const wail = 650 + Math.sin(this.sirenPhase) * 230;
        this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.03);
        this.sirenGain.gain.setTargetAtTime(Math.min(0.075, sirenIntensity * 0.07) * mv, now, 0.1);
      }
    }

    if (!this.muted && ambientActive && !radioPlaying) {
      this.firecrackerTimer -= dt;
      if (this.firecrackerTimer <= 0) {
        this.playAmbientFirecrackerBurst(inVehicle ? 1.0 : 0.78);
        this.firecrackerTimer = 0.65 + Math.random() * 0.95;
      }
    } else {
      // Bring ambient firecrackers in smoothly shortly after radio pauses or stops
      this.firecrackerTimer = Math.min(this.firecrackerTimer, 0.25);
    }
  }

  private playAmbientFirecrackerBurst(vol = 1): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const count = 4 + Math.floor(Math.random() * 6);
    const farDist = 0.55 + Math.random() * 0.45;
    let offset = 0;

    for (let i = 0; i < count; i++) {
      const t = now + offset;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1250 + Math.random() * 1850, t);
      filter.Q.value = 1.3 + Math.random() * 1.1;

      const gain = this.ctx.createGain();
      const peak = (0.03 + Math.random() * 0.028) * vol * farDist;
      const dur = 0.032 + Math.random() * 0.03;
      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t);
      src.stop(t + dur + 0.015);

      // Occasional warm muted paper thump to evoke distant CNY firecracker strings
      if (i === 0 || (i === count - 1 && Math.random() < 0.65)) {
        const thump = this.ctx.createBufferSource();
        thump.buffer = this.noiseBuffer;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(420 + Math.random() * 180, t);
        const tg = this.ctx.createGain();
        tg.gain.setValueAtTime(0.028 * vol * farDist, t);
        tg.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);
        thump.connect(lp);
        lp.connect(tg);
        tg.connect(this.ctx.destination);
        thump.start(t);
        thump.stop(t + 0.11);
      }

      offset += 0.045 + Math.random() * 0.065;
    }
  }

  public playGunshot(weapon: WeaponId, volume = 1): void {
    if (weapon === 'none' || this.muted || !this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    if (weapon === 'rpg') {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(1100, now + 0.35);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.28 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + 0.58);
      return;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const isRifle = weapon === 'rifle';
    filter.frequency.setValueAtTime(isRifle ? 1400 : 1900, now);
    filter.frequency.exponentialRampToValueAtTime(360, now + (isRifle ? 0.11 : 0.08));
    filter.Q.value = 0.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime((isRifle ? 0.22 : 0.18) * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isRifle ? 0.14 : 0.1));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.16);

    // Subtle low punch
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isRifle ? 165 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.08);
    oGain.gain.setValueAtTime(0.16 * volume, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(oGain);
    oGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playExplosion(scale = 1): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const dur = 0.85 + scale * 0.4;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(850, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(Math.min(0.55, 0.36 * scale), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.05);

    const boom = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(110, now);
    boom.frequency.exponentialRampToValueAtTime(24, now + 0.55);
    bGain.gain.setValueAtTime(Math.min(0.45, 0.32 * scale), now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    boom.connect(bGain);
    bGain.connect(this.ctx.destination);
    boom.start(now);
    boom.stop(now + 0.65);
  }

  public playCarDoor(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.12);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playHorn(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [392, 494].forEach((freq) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.setValueAtTime(0.06, now + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    });
  }

  /** Friendly Malaysian CNY "honk-honk!" double horn for kampung traffic arriving at gates or passing cars. */
  public playDoubleHorn(volume = 0.75): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const v = Math.min(1, Math.max(0.1, volume));
    [0, 0.21].forEach((offset) => {
      [415, 523].forEach((freq) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1180;
        const t = now + offset;
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.048 * v, t + 0.012);
        gain.gain.setValueAtTime(0.045 * v, t + 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.155);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.17);
      });
    });
  }

  /** Crisp close-range firecracker pop string for kids playing firecrackers in Raub CNY Kampung. */
  public playFirecrackerPop(volume = 0.65): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const v = Math.min(1, Math.max(0.1, volume));
    const pops = 2 + Math.floor(Math.random() * 4);
    let offset = 0;
    for (let i = 0; i < pops; i++) {
      const t = now + offset;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1600 + Math.random() * 1900, t);
      filter.Q.value = 1.6;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.075 * v, t + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.036);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t);
      src.stop(t + 0.045);
      offset += 0.04 + Math.random() * 0.055;
    }
  }

  public playCrash(severity = 1): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const clamped = Math.min(2.2, Math.max(0.5, severity));

    // Metallic crumple burst (bandpass noise)
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620 + clamped * 180, now);
    bp.frequency.exponentialRampToValueAtTime(140, now + 0.28);
    bp.Q.value = 1.6;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(Math.min(0.42, 0.2 * clamped), now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.36);

    // Low chassis thud
    const thud = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(125, now);
    thud.frequency.exponentialRampToValueAtTime(32, now + 0.18);
    tGain.gain.setValueAtTime(Math.min(0.38, 0.22 * clamped), now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    thud.connect(tGain);
    tGain.connect(this.ctx.destination);
    thud.start(now);
    thud.stop(now + 0.24);

    // High glass/trim crunch on harder impacts
    if (clamped >= 1.2) {
      const glass = this.ctx.createBufferSource();
      glass.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2400, now + 0.03);
      const gGain = this.ctx.createGain();
      gGain.gain.setValueAtTime(0.14, now + 0.03);
      gGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      glass.connect(hp);
      hp.connect(gGain);
      gGain.connect(this.ctx.destination);
      glass.start(now + 0.03);
      glass.stop(now + 0.22);
    }
  }

  public playSignalTick(high: boolean): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(high ? 1150 : 880, now);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 3;
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  public playSpeedBump(intensity = 1): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const amp = Math.min(1.4, Math.max(0.4, intensity));
    // Double axle thump over Malaysian bonggol (front wheels then rear wheels!)
    [0, 0.14].forEach((offset, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + offset;
      osc.frequency.setValueAtTime(idx === 0 ? 96 : 82, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.1);
      gain.gain.setValueAtTime(0.16 * amp, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  public playRumbleDuk(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.055);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playThunder(): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(210, now);
    lp.frequency.exponentialRampToValueAtTime(55, now + 1.4);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 1.5);
  }

  public playWantedUp(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25].forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public stopTransitAnnouncement(): void {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore speech errors
    }
  }

  public playTransitAnnouncement(enText: string): void {
    if (this.muted || !enText) return;
    // Authentic 3-note platform arrival chime
    if (this.ctx && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      const notes = [659.25, 523.25, 392.0]; // E5 -> C5 -> G4
      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const t = now + idx * 0.22;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.085, t + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    }

    // English-only announcement preferring Google US English (female)
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const synth = window.speechSynthesis;
      synth.cancel();

      const pickGoogleUsFemale = (voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined => {
        return (
          voices.find((v) => /google\s*us\s*english/i.test(v.name)) ??
          voices.find((v) => /^en-US$/i.test(v.lang) && /female|zira|samantha|aria|jenny|ava|allison|victoria|google/i.test(v.name)) ??
          voices.find((v) => /^en-US$/i.test(v.lang)) ??
          voices.find((v) => /^en(-|_)/i.test(v.lang) && /female|google/i.test(v.name)) ??
          voices.find((v) => /^en(-|_)/i.test(v.lang))
        );
      };

      const speakNow = () => {
        const voices = synth.getVoices();
        const enVoice = pickGoogleUsFemale(voices);
        const enUtter = new SpeechSynthesisUtterance(enText);
        enUtter.lang = enVoice?.lang || 'en-US';
        if (enVoice) enUtter.voice = enVoice;
        enUtter.rate = 0.98;
        enUtter.pitch = 1.02;
        enUtter.volume = 0.95;
        synth.speak(enUtter);
      };

      if (synth.getVoices().length > 0) {
        speakNow();
      } else {
        let spoke = false;
        const onVoices = () => {
          if (spoke) return;
          spoke = true;
          synth.removeEventListener('voiceschanged', onVoices);
          speakNow();
        };
        synth.addEventListener('voiceschanged', onVoices);
        window.setTimeout(onVoices, 250);
      }
    } catch {
      // ignore if speech synthesis is unavailable
    }
  }

  public playFireworkLaunch(distanceGain = 1): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const vol = Math.min(1, Math.max(0.06, distanceGain));
    const now = this.ctx.currentTime;

    // Soft rising whistle whoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(2200, now + 0.55);
    bp.Q.value = 3.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055 * vol, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.65);

    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(1180 + Math.random() * 260, now + 0.52);
    oGain.gain.setValueAtTime(0.001, now);
    oGain.gain.linearRampToValueAtTime(0.018 * vol, now + 0.05);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
    osc.connect(oGain);
    oGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  public playFireworkBurst(distanceGain = 1, heavy = false): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const vol = Math.min(1, Math.max(0.08, distanceGain));
    const now = this.ctx.currentTime;
    const dur = heavy ? 1.15 : 0.78;

    // 1. Crisp aerial shell crack + warm rolling boom
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(heavy ? 1800 : 1450, now);
    lp.frequency.exponentialRampToValueAtTime(115, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime((heavy ? 0.34 : 0.24) * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.05);

    // 2. Sub-bass chest thump
    const boom = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(heavy ? 128 : 148, now);
    boom.frequency.exponentialRampToValueAtTime(28, now + (heavy ? 0.48 : 0.34));
    bGain.gain.setValueAtTime((heavy ? 0.28 : 0.19) * vol, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.52 : 0.38));
    boom.connect(bGain);
    bGain.connect(this.ctx.destination);
    boom.start(now);
    boom.stop(now + 0.55);

    // 3. Festive sparkling crackle pops following the main bloom
    const crackleCount = heavy ? 6 : 3;
    for (let i = 0; i < crackleCount; i++) {
      const delay = 0.08 + i * (0.05 + Math.random() * 0.07);
      const pop = this.ctx.createBufferSource();
      pop.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(2600 + Math.random() * 2400, now + delay);
      hp.Q.value = 1.8;
      const pGain = this.ctx.createGain();
      pGain.gain.setValueAtTime(0.075 * vol, now + delay);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.045 + Math.random() * 0.03);
      pop.connect(hp);
      hp.connect(pGain);
      pGain.connect(this.ctx.destination);
      pop.start(now + delay);
      pop.stop(now + delay + 0.09);
    }
  }

  public playCashRegister(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const freqs = [1046.5, 1318.5, 1568.0];
    freqs.forEach((f, i) => {
      if (!this.ctx) return;
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playNyeConcertBeat(distanceGain = 1, midnight = false, step = 0): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const vol = Math.min(1, Math.max(0, distanceGain));
    if (vol < 0.03) return;
    const now = this.ctx.currentTime;

    // Punchy pop-EDM kick on every beat
    const kick = this.ctx.createOscillator();
    const kGain = this.ctx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(142, now);
    kick.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    kGain.gain.setValueAtTime(0.18 * vol, now);
    kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    kick.connect(kGain);
    kGain.connect(this.ctx.destination);
    kick.start(now);
    kick.stop(now + 0.2);

    // Bright synth chord / vocal melody line (uplifting pentatonic melody)
    const melody = midnight
      ? [523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 783.99]
      : [440.0, 523.25, 659.25, 587.33, 493.88, 523.25, 659.25, 783.99];
    const bass = [130.81, 130.81, 146.83, 146.83, 164.81, 164.81, 196.0, 196.0];
    const idx = step % melody.length;

    const synth = this.ctx.createOscillator();
    const sFilter = this.ctx.createBiquadFilter();
    const sGain = this.ctx.createGain();
    synth.type = 'triangle';
    synth.frequency.setValueAtTime(melody[idx], now);
    sFilter.type = 'lowpass';
    sFilter.frequency.value = midnight ? 2800 : 2100;
    sGain.gain.setValueAtTime(0.001, now);
    sGain.gain.linearRampToValueAtTime((midnight ? 0.085 : 0.065) * vol, now + 0.025);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    synth.connect(sFilter);
    sFilter.connect(sGain);
    sGain.connect(this.ctx.destination);
    synth.start(now);
    synth.stop(now + 0.36);

    // Warm bass pulse on even steps
    if (step % 2 === 0) {
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = 'sawtooth';
      const bFilt = this.ctx.createBiquadFilter();
      bFilt.type = 'lowpass';
      bFilt.frequency.value = 340;
      bOsc.frequency.setValueAtTime(bass[Math.floor(idx / 1) % bass.length], now);
      bGain.gain.setValueAtTime(0.075 * vol, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      bOsc.connect(bFilt);
      bFilt.connect(bGain);
      bGain.connect(this.ctx.destination);
      bOsc.start(now);
      bOsc.stop(now + 0.34);
    }

    // Crisp offbeat hi-hat shimmer
    if (this.noiseBuffer) {
      const hat = this.ctx.createBufferSource();
      hat.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6500;
      const hGain = this.ctx.createGain();
      hGain.gain.setValueAtTime(0.032 * vol, now + 0.22);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      hat.connect(hp);
      hp.connect(hGain);
      hGain.connect(this.ctx.destination);
      hat.start(now + 0.22);
      hat.stop(now + 0.3);
    }
  }

  public playCountdownBeep(isZero = false, distanceGain = 1): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const vol = Math.min(1, Math.max(0.15, distanceGain));
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isZero ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isZero ? 1046.5 : 880, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime((isZero ? 0.26 : 0.16) * vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isZero ? 0.65 : 0.22));
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (isZero ? 0.7 : 0.24));
  }

  public playMidnightFanfare(distanceGain = 1): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const vol = Math.min(1, Math.max(0.2, distanceGain));
    const now = this.ctx.currentTime;

    // Jubilant C-major brass/chime fanfare chord
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      if (!this.ctx) return;
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i < 3 ? 'sawtooth' : 'triangle';
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 2400;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09 * vol, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.55);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 1.6);
    });

    // Warm crowd cheer noise swell
    if (this.noiseBuffer) {
      const cheer = this.ctx.createBufferSource();
      cheer.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, now);
      bp.Q.value = 0.65;
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.001, now);
      cg.gain.linearRampToValueAtTime(0.18 * vol, now + 0.35);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 2.8);
      cheer.connect(bp);
      bp.connect(cg);
      cg.connect(this.ctx.destination);
      cheer.start(now);
      cheer.stop(now + 2.9);
    }
  }

  public dispose(): void {
    this.stopTransitAnnouncement();
    try {
      this.engineOsc?.stop();
      this.sirenOsc?.stop();
      void this.ctx?.close();
    } catch {
      // ignore close errors
    }
    this.ctx = null;
  }
}
