import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAppStore } from '../../store/useAppStore';
import { LocationId } from '../../types/world';

interface AudioGraph {
  ctx: AudioContext;
  masterGain: GainNode;
  breezeGain: GainNode;
  cafeGain: GainNode;
  indoorGain: GainNode;
  noiseBuffer: AudioBuffer;
}

const OUTDOOR_ZONES: Set<LocationId> = new Set(['plaza', 'art-walk', 'gardens', 'entrance']);
const SEMI_OUTDOOR_ZONES: Set<LocationId> = new Set(['entrance']);

function createPinkNoiseBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * seconds;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;

  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
    b6 = white * 0.115926;
  }
  return buffer;
}

function buildAudioGraph(): AudioGraph | null {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(ctx.destination);

  const noiseBuffer = createPinkNoiseBuffer(ctx, 4);

  // 1. Outdoor Breeze bed (LFO-modulated bandpass pink noise)
  const breezeSrc = ctx.createBufferSource();
  breezeSrc.buffer = noiseBuffer;
  breezeSrc.loop = true;

  const breezeFilter = ctx.createBiquadFilter();
  breezeFilter.type = 'bandpass';
  breezeFilter.frequency.value = 360;
  breezeFilter.Q.value = 0.85;

  const breezeLfo = ctx.createOscillator();
  breezeLfo.frequency.value = 0.14;
  const breezeLfoGain = ctx.createGain();
  breezeLfoGain.gain.value = 140;
  breezeLfo.connect(breezeLfoGain);
  breezeLfoGain.connect(breezeFilter.frequency);
  breezeLfo.start();

  const breezeGain = ctx.createGain();
  breezeGain.gain.value = 0;
  breezeSrc.connect(breezeFilter);
  breezeFilter.connect(breezeGain);
  breezeGain.connect(masterGain);
  breezeSrc.start();

  // 2. Café warm murmur bed (low-mid filtered noise)
  const cafeSrc = ctx.createBufferSource();
  cafeSrc.buffer = noiseBuffer;
  cafeSrc.loop = true;

  const cafeFilter = ctx.createBiquadFilter();
  cafeFilter.type = 'bandpass';
  cafeFilter.frequency.value = 540;
  cafeFilter.Q.value = 1.4;

  const cafeGain = ctx.createGain();
  cafeGain.gain.value = 0;
  cafeSrc.connect(cafeFilter);
  cafeFilter.connect(cafeGain);
  cafeGain.connect(masterGain);
  cafeSrc.start();

  // 3. Soft Indoor Architectural Room Tone
  const indoorSrc = ctx.createBufferSource();
  indoorSrc.buffer = noiseBuffer;
  indoorSrc.loop = true;

  const indoorFilter = ctx.createBiquadFilter();
  indoorFilter.type = 'lowpass';
  indoorFilter.frequency.value = 210;

  const indoorGain = ctx.createGain();
  indoorGain.gain.value = 0;
  indoorSrc.connect(indoorFilter);
  indoorFilter.connect(indoorGain);
  indoorGain.connect(masterGain);
  indoorSrc.start();

  return {
    ctx,
    masterGain,
    breezeGain,
    cafeGain,
    indoorGain,
    noiseBuffer,
  };
}

function triggerBirdChirp(graph: AudioGraph, level: number): void {
  const { ctx, masterGain } = graph;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  const baseFreq = 2100 + Math.random() * 1400;
  osc.type = 'sine';
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, now + 0.07);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, now + 0.16);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.032 * level, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.2);
}

function triggerCricketTrill(graph: AudioGraph, level: number): void {
  const { ctx, masterGain } = graph;
  const now = ctx.currentTime;
  for (let pulse = 0; pulse < 3; pulse++) {
    const start = now + pulse * 0.065;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(4150 + Math.random() * 220, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.015 * level, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.048);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(start);
    osc.stop(start + 0.055);
  }
}

function triggerCafeClink(graph: AudioGraph, level: number): void {
  const { ctx, masterGain } = graph;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(2150 + Math.random() * 800, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.022 * level, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.16);
}

function triggerFootstep(graph: AudioGraph, isIndoors: boolean): void {
  const { ctx, masterGain, noiseBuffer } = graph;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = isIndoors ? 920 + Math.random() * 240 : 480 + Math.random() * 180;
  filter.Q.value = isIndoors ? 2.4 : 1.1;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(isIndoors ? 0.09 : 0.075, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);

  const offset = Math.random() * Math.max(0.1, noiseBuffer.duration - 0.15);
  src.start(now, offset, 0.1);
}

export const SpatialAudioManager: React.FC = () => {
  const graphRef = useRef<AudioGraph | null>(null);
  const lastPosRef = useRef<[number, number, number] | null>(null);
  const stepDistRef = useRef(0);
  const nextNatureEventRef = useRef(1.5);
  const nextCafeClinkRef = useRef(3.2);

  // Lazy-init & safely resume AudioContext on first user interaction
  useEffect(() => {
    const ensureAudio = () => {
      if (!useAppStore.getState().audioEnabled) return;
      if (!graphRef.current) {
        graphRef.current = buildAudioGraph();
      }
      if (graphRef.current && graphRef.current.ctx.state === 'suspended') {
        graphRef.current.ctx.resume().catch(() => {});
      }
    };

    const unsubscribe = useAppStore.subscribe((state, prev) => {
      if (state.audioEnabled && !prev.audioEnabled) {
        ensureAudio();
      }
    });

    window.addEventListener('pointerdown', ensureAudio);
    window.addEventListener('keydown', ensureAudio);

    return () => {
      unsubscribe();
      window.removeEventListener('pointerdown', ensureAudio);
      window.removeEventListener('keydown', ensureAudio);
      if (graphRef.current) {
        graphRef.current.ctx.close().catch(() => {});
        graphRef.current = null;
      }
    };
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const state = useAppStore.getState();
    const graph = graphRef.current;
    if (!graph || graph.ctx.state !== 'running') return;

    const now = graph.ctx.currentTime;
    const masterTarget = state.audioEnabled ? state.audioVolume : 0;
    graph.masterGain.gain.setTargetAtTime(masterTarget, now, 0.18);

    if (!state.audioEnabled || state.audioVolume <= 0.001) return;

    const [px, py, pz] = state.playerPosition;
    const isOutdoors = OUTDOOR_ZONES.has(state.currentLocation);
    const isSemiOutdoor = SEMI_OUTDOOR_ZONES.has(state.currentLocation);
    const isNight = state.timeOfDay === 'night';

    // Proximity to v2 Café @ Mountain View (x: 14..38, z: -24..-4) & Elevated Patio (x: 14..46, z: -16..4)
    const cafeDist = Math.hypot(px - 28, pz - -10);
    const cafeProximity = Math.max(0, 1 - cafeDist / 28);

    // Smooth crossfade continuous ambient beds
    const targetBreeze = isOutdoors
      ? isSemiOutdoor
        ? isNight
          ? 0.11
          : 0.18
        : isNight
          ? 0.16
          : 0.28
      : 0.04;
    const targetCafe = cafeProximity * (state.activityMode === 'quiet-morning' ? 0.14 : 0.24);
    const targetIndoor = isOutdoors ? (isSemiOutdoor ? 0.07 : 0.02) : 0.16;

    graph.breezeGain.gain.setTargetAtTime(targetBreeze, now, 0.35);
    graph.cafeGain.gain.setTargetAtTime(targetCafe, now, 0.35);
    graph.indoorGain.gain.setTargetAtTime(targetIndoor, now, 0.35);

    // Periodic outdoor birdsong (day) or crickets (night)
    nextNatureEventRef.current -= dt;
    if (nextNatureEventRef.current <= 0) {
      if (isOutdoors) {
        if (isNight) {
          triggerCricketTrill(graph, 0.9);
          nextNatureEventRef.current = 1.6 + Math.random() * 2.4;
        } else {
          triggerBirdChirp(graph, state.timeOfDay === 'morning' ? 1.0 : 0.72);
          nextNatureEventRef.current = 2.0 + Math.random() * 3.8;
        }
      } else {
        nextNatureEventRef.current = 2.0;
      }
    }

    // Occasional ceramic cup / espresso clink near Café
    nextCafeClinkRef.current -= dt;
    if (nextCafeClinkRef.current <= 0) {
      if (cafeProximity > 0.25) {
        triggerCafeClink(graph, cafeProximity);
      }
      nextCafeClinkRef.current = 3.5 + Math.random() * 5.0;
    }

    // Procedural footsteps in first-person / third-person movement modes
    const isWalkingMode =
      state.cameraMode === 'first-person' || state.cameraMode === 'third-person';
    if (lastPosRef.current && isWalkingMode) {
      const dx = px - lastPosRef.current[0];
      const dz = pz - lastPosRef.current[2];
      const moved = Math.hypot(dx, dz);
      // Ignore teleports (jumps > 3 m in a single frame)
      if (moved > 0.005 && moved < 3.0) {
        stepDistRef.current += moved;
        if (stepDistRef.current >= 0.78) {
          stepDistRef.current = 0;
          triggerFootstep(graph, !isOutdoors);
        }
      }
    }
    lastPosRef.current = [px, py, pz];
  });

  return null;
};
