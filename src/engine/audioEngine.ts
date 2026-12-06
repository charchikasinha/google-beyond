import type {
  ActivityMode,
  AudioSettings,
  SurfaceType,
  TimeOfDay,
  Vec3Tuple,
} from '../types/world';
import { CAFE_AUDIO_ORIGIN, isPointIndoor } from '../scene/siteLayout';

export class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private cafeGain: GainNode | null = null;
  private footstepsGain: GainNode | null = null;
  private uiGain: GainNode | null = null;

  private breezeFilter: BiquadFilterNode | null = null;
  private breezeGain: GainNode | null = null;
  private indoorGain: GainNode | null = null;
  private cafeLiveGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private unlocked = false;
  private settings: AudioSettings;
  private nextBirdTimer = 2.5;
  private nextEspressoTimer = 6.0;
  private elapsed = 0;

  constructor(initialSettings: AudioSettings) {
    this.settings = { ...initialSettings };
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  /**
   * Lazily creates and resumes Web Audio graph cleanly inside a user gesture.
   * Uses 100% synthesized procedural audio with zero external asset fetches.
   */
  public unlock(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.buildGraph(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Browser may still require an active gesture; will retry next interaction.
      });
    }

    this.unlocked = this.ctx.state === 'running' || true;
    this.applyVolumes();
    return this.unlocked;
  }

  public updateSettings(next: AudioSettings): void {
    this.settings = { ...next };
    this.applyVolumes();
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Pink-ish filtered noise via Paul Kellet approximation
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
    }
    return buffer;
  }

  private buildGraph(ctx: AudioContext): void {
    this.masterGain = ctx.createGain();
    this.ambienceGain = ctx.createGain();
    this.cafeGain = ctx.createGain();
    this.footstepsGain = ctx.createGain();
    this.uiGain = ctx.createGain();

    this.ambienceGain.connect(this.masterGain);
    this.cafeGain.connect(this.masterGain);
    this.footstepsGain.connect(this.masterGain);
    this.uiGain.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    this.noiseBuffer = this.createNoiseBuffer(ctx, 5);

    // 1. Outdoor California breeze bed
    const breezeSrc = ctx.createBufferSource();
    breezeSrc.buffer = this.noiseBuffer;
    breezeSrc.loop = true;

    this.breezeFilter = ctx.createBiquadFilter();
    this.breezeFilter.type = 'bandpass';
    this.breezeFilter.frequency.value = 340;
    this.breezeFilter.Q.value = 0.85;

    this.breezeGain = ctx.createGain();
    this.breezeGain.gain.value = 0.14;

    breezeSrc.connect(this.breezeFilter);
    this.breezeFilter.connect(this.breezeGain);
    this.breezeGain.connect(this.ambienceGain);
    breezeSrc.start();

    // 2. Subtle warm indoor hall room tone
    const indoorSrc = ctx.createBufferSource();
    indoorSrc.buffer = this.noiseBuffer;
    indoorSrc.loop = true;

    const indoorFilter = ctx.createBiquadFilter();
    indoorFilter.type = 'lowpass';
    indoorFilter.frequency.value = 220;

    this.indoorGain = ctx.createGain();
    this.indoorGain.gain.value = 0.0;

    indoorSrc.connect(indoorFilter);
    indoorFilter.connect(this.indoorGain);
    this.indoorGain.connect(this.ambienceGain);
    indoorSrc.start();

    // 3. Spatial Café @ Mountain View warm murmur bed
    const cafeSrc = ctx.createBufferSource();
    cafeSrc.buffer = this.noiseBuffer;
    cafeSrc.loop = true;

    const cafeFilter = ctx.createBiquadFilter();
    cafeFilter.type = 'bandpass';
    cafeFilter.frequency.value = 620;
    cafeFilter.Q.value = 1.6;

    this.cafeLiveGain = ctx.createGain();
    this.cafeLiveGain.gain.value = 0.0;

    cafeSrc.connect(cafeFilter);
    cafeFilter.connect(this.cafeLiveGain);
    this.cafeLiveGain.connect(this.cafeGain);
    cafeSrc.start();

    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.08);
    this.ambienceGain?.gain.setTargetAtTime(this.settings.ambienceVolume, now, 0.08);
    this.cafeGain?.gain.setTargetAtTime(this.settings.cafeVolume, now, 0.08);
    this.footstepsGain?.gain.setTargetAtTime(this.settings.footstepsVolume, now, 0.05);
    this.uiGain?.gain.setTargetAtTime(this.settings.uiVolume, now, 0.05);
  }

  /**
   * Updates spatial soundscape every frame based on visitor coordinates,
   * indoor/outdoor acoustics, time of day, and campus activity level.
   */
  public update(
    dt: number,
    listenerPos: Vec3Tuple,
    timeOfDay: TimeOfDay,
    activityMode: ActivityMode,
  ): void {
    if (!this.ctx || !this.unlocked || this.ctx.state !== 'running' || this.settings.muted) {
      return;
    }

    this.elapsed += dt;
    const now = this.ctx.currentTime;
    const indoor = isPointIndoor(listenerPos[0], listenerPos[2]);

    // Gentle wind gusts outdoors, sheltered indoors
    const gust = 0.72 + Math.sin(this.elapsed * 0.37) * 0.18 + Math.sin(this.elapsed * 0.83) * 0.1;
    const breezeTarget = indoor ? 0.025 : 0.14 * gust;
    this.breezeGain?.gain.setTargetAtTime(breezeTarget, now, 0.25);
    this.breezeFilter?.frequency.setTargetAtTime(indoor ? 180 : 320 + gust * 140, now, 0.25);
    this.indoorGain?.gain.setTargetAtTime(indoor ? 0.095 : 0.0, now, 0.25);

    // Distance-attenuated Café warmth
    const dx = listenerPos[0] - CAFE_AUDIO_ORIGIN[0];
    const dy = listenerPos[1] - CAFE_AUDIO_ORIGIN[1];
    const dz = listenerPos[2] - CAFE_AUDIO_ORIGIN[2];
    const cafeDist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const distAtten = Math.max(0, 1 - cafeDist / 34);
    const activityScale =
      activityMode === 'event' ? 1.25 : activityMode === 'lively' ? 1.0 : 0.5;
    const cafeTarget = distAtten * distAtten * 0.24 * activityScale;
    this.cafeLiveGain?.gain.setTargetAtTime(cafeTarget, now, 0.18);

    // Synthesized California songbirds outdoors during daylight
    this.nextBirdTimer -= dt;
    if (this.nextBirdTimer <= 0) {
      const birdActivity =
        timeOfDay === 'night'
          ? 0.08
          : timeOfDay === 'sunset'
            ? 0.35
            : timeOfDay === 'morning'
              ? 1.15
              : 0.8;
      this.nextBirdTimer = (3.2 + Math.random() * 5.8) / Math.max(0.25, birdActivity);
      if (!indoor && listenerPos[1] < 26 && Math.random() < birdActivity) {
        this.playBirdChirp(timeOfDay === 'morning' ? 0.065 : 0.045);
      }
    }

    // Subtle espresso steam hiss when close to Café @ Mountain View
    this.nextEspressoTimer -= dt;
    if (this.nextEspressoTimer <= 0) {
      this.nextEspressoTimer = 7 + Math.random() * 10;
      if (distAtten > 0.32) {
        this.playEspressoSteam(distAtten * 0.06 * activityScale);
      }
    }
  }

  private playBirdChirp(volume: number): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const notes = Math.random() > 0.45 ? 3 : 2;
    const baseFreq = 2600 + Math.random() * 1100;

    for (let i = 0; i < notes; i++) {
      const start = now + i * (0.11 + Math.random() * 0.05);
      const dur = 0.08 + Math.random() * 0.05;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * (1 + i * 0.08), start);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * (1.26 - i * 0.05), start + dur);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + dur * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(gain);
      gain.connect(this.ambienceGain);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    }
  }

  private playEspressoSteam(volume: number): void {
    if (!this.ctx || !this.cafeGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 3400;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.cafeGain);
    src.start(now, Math.random() * 2, 0.78);
  }

  /**
   * Plays a crisp surface-aware footstep sound (stone/terrazzo/wood/grass/asphalt).
   */
  public playFootstep(surface: SurfaceType, sprinting: boolean): void {
    if (!this.ctx || !this.footstepsGain || !this.noiseBuffer || !this.unlocked || this.settings.muted) {
      return;
    }
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const gainScale = sprinting ? 1.25 : 0.85;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (surface === 'grass') {
      filter.type = 'bandpass';
      filter.frequency.value = 2100 * pitchJitter;
      filter.Q.value = 1.2;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.16 * gainScale, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    } else if (surface === 'wood') {
      filter.type = 'bandpass';
      filter.frequency.value = 460 * pitchJitter;
      filter.Q.value = 2.2;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.24 * gainScale, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

      // Subtle warm wood body thud
      const osc = this.ctx.createOscillator();
      const thudGain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(145 * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.065);
      thudGain.gain.setValueAtTime(0.07 * gainScale, now);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      osc.connect(thudGain);
      thudGain.connect(this.footstepsGain);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (surface === 'terrazzo' || surface === 'stone') {
      filter.type = 'bandpass';
      filter.frequency.value = (surface === 'terrazzo' ? 1450 : 1080) * pitchJitter;
      filter.Q.value = 1.8;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18 * gainScale, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
    } else {
      // Asphalt
      filter.type = 'bandpass';
      filter.frequency.value = 1650 * pitchJitter;
      filter.Q.value = 1.4;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.17 * gainScale, now + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    }

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.footstepsGain);
    src.start(now, Math.random() * 3, 0.14);
  }

  /**
   * Plays subtle pleasant UI & discovery feedback chimes.
   */
  public playUiChime(kind: 'click' | 'open' | 'discover' | 'order' = 'click'): void {
    if (!this.ctx || !this.uiGain || !this.unlocked || this.settings.muted) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const notes: Record<typeof kind, number[]> = {
      click: [660],
      open: [523.25, 659.25],
      discover: [523.25, 659.25, 783.99, 1046.5],
      order: [587.33, 739.99, 880],
    };

    notes[kind].forEach((freq, idx) => {
      if (!this.ctx || !this.uiGain) return;
      const start = now + idx * 0.07;
      const dur = kind === 'click' ? 0.08 : 0.24;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(gain);
      gain.connect(this.uiGain);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.unlocked = false;
  }
}
