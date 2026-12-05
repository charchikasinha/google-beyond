import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore';
import { PODIUM_ELEVATION } from '../../config/worldLayout';
import { TimeOfDay } from '../../types/world';

interface AtmospherePreset {
  sunPosition: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  fillColor: string;
  fillIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  skyZenith: string;
  skyHorizon: string;
  skyGround: string;
  sunGlowColor: string;
  sunGlowStrength: number;
  nightFactor: number;
  interiorGlow: number;
  exposure: number;
}

const ATMOSPHERE_PRESETS: Record<TimeOfDay, AtmospherePreset> = {
  morning: {
    sunPosition: [78, 42, 46],
    sunColor: '#ffefd4',
    sunIntensity: 1.9,
    fillColor: '#b7d7f7',
    fillIntensity: 0.45,
    hemiSky: '#c7e2ff',
    hemiGround: '#8b9980',
    hemiIntensity: 0.72,
    ambientColor: '#dce9f7',
    ambientIntensity: 0.34,
    fogColor: '#d9e8f5',
    fogNear: 58,
    fogFar: 235,
    skyZenith: '#4a8fe0',
    skyHorizon: '#d9ecfa',
    skyGround: '#c4d2c7',
    sunGlowColor: '#ffe3b3',
    sunGlowStrength: 0.55,
    nightFactor: 0,
    interiorGlow: 0.15,
    exposure: 1.04,
  },
  afternoon: {
    sunPosition: [42, 86, 36],
    sunColor: '#fffdf7',
    sunIntensity: 2.3,
    fillColor: '#c2defa',
    fillIntensity: 0.5,
    hemiSky: '#a8d4ff',
    hemiGround: '#9aa08c',
    hemiIntensity: 0.82,
    ambientColor: '#e6eff8',
    ambientIntensity: 0.38,
    fogColor: '#cfe4f7',
    fogNear: 68,
    fogFar: 265,
    skyZenith: '#2b77d4',
    skyHorizon: '#c5e2fa',
    skyGround: '#b9c9bc',
    sunGlowColor: '#fff7e0',
    sunGlowStrength: 0.38,
    nightFactor: 0,
    interiorGlow: 0.08,
    exposure: 1.06,
  },
  'golden-hour': {
    sunPosition: [-86, 22, 30],
    sunColor: '#ffb163',
    sunIntensity: 2.05,
    fillColor: '#8eb2e0',
    fillIntensity: 0.42,
    hemiSky: '#f5be8e',
    hemiGround: '#6b5e50',
    hemiIntensity: 0.65,
    ambientColor: '#f2ccb0',
    ambientIntensity: 0.3,
    fogColor: '#ecc29b',
    fogNear: 50,
    fogFar: 215,
    skyZenith: '#38629c',
    skyHorizon: '#f7b97e',
    skyGround: '#8c6f59',
    sunGlowColor: '#ff9d42',
    sunGlowStrength: 0.85,
    nightFactor: 0.18,
    interiorGlow: 0.55,
    exposure: 1.04,
  },
  sunset: {
    sunPosition: [-102, 8, 18],
    sunColor: '#ff7340',
    sunIntensity: 1.2,
    fillColor: '#6d7ab8',
    fillIntensity: 0.36,
    hemiSky: '#cc7a7a',
    hemiGround: '#3d3540',
    hemiIntensity: 0.52,
    ambientColor: '#a67b87',
    ambientIntensity: 0.28,
    fogColor: '#b57472',
    fogNear: 42,
    fogFar: 195,
    skyZenith: '#1e2b58',
    skyHorizon: '#e87858',
    skyGround: '#4a3542',
    sunGlowColor: '#ff5d2e',
    sunGlowStrength: 1.05,
    nightFactor: 0.62,
    interiorGlow: 0.95,
    exposure: 1.0,
  },
  night: {
    sunPosition: [-50, 62, -45],
    sunColor: '#9fbce8',
    sunIntensity: 0.58,
    fillColor: '#3a5482',
    fillIntensity: 0.25,
    hemiSky: '#243a66',
    hemiGround: '#1a1d26',
    hemiIntensity: 0.42,
    ambientColor: '#2a3c5c',
    ambientIntensity: 0.24,
    fogColor: '#0e172a',
    fogNear: 38,
    fogFar: 180,
    skyZenith: '#050914',
    skyHorizon: '#162544',
    skyGround: '#0a101d',
    sunGlowColor: '#6b8cc2',
    sunGlowStrength: 0.22,
    nightFactor: 1.0,
    interiorGlow: 1.35,
    exposure: 0.96,
  },
};

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uGround;
  uniform vec3 uSunDir;
  uniform vec3 uSunGlowColor;
  uniform float uSunGlowStrength;

  varying vec3 vWorldDir;

  void main() {
    vec3 dir = normalize(vWorldDir);
    float y = dir.y;

    // Smooth sky gradient above and below horizon
    float upperMix = pow(clamp(y, 0.0, 1.0), 0.52);
    vec3 sky = mix(uHorizon, uZenith, upperMix);

    float lowerMix = smoothstep(0.0, -0.22, y);
    sky = mix(sky, uGround, lowerMix);

    // Subtle atmospheric horizon band
    float horizonBand = exp(-abs(y) * 9.0) * 0.16;
    sky += uHorizon * horizonBand;

    // Solar / sunset directional glow
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float wideHalo = pow(sunDot, 5.0) * 0.42 * uSunGlowStrength;
    float tightDisc = pow(sunDot, 220.0) * 1.15 * uSunGlowStrength;
    sky += uSunGlowColor * (wideHalo + tightDisc);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

interface ArchitecturalLightDef {
  id: string;
  position: [number, number, number];
  color: string;
  baseIntensity: number;
  distance: number;
  highOnly?: boolean;
}

const ARCHITECTURAL_LIGHTS: ArchitecturalLightDef[] = [
  // Elevated Promenade & Grand Stairs warm canopy soffit glow (Y = PODIUM_ELEVATION + ...)
  { id: 'promenade-center', position: [0, PODIUM_ELEVATION + 5.2, 2], color: '#ffdfa8', baseIntensity: 18, distance: 28 },
  // Google Store warm gallery glow (x: -38..-14, z: -24..-4)
  { id: 'store-main', position: [-26, PODIUM_ELEVATION + 5.2, -14], color: '#fff1d9', baseIntensity: 17, distance: 26 },
  { id: 'store-front', position: [-23, PODIUM_ELEVATION + 4.0, -3], color: '#e6f0ff', baseIntensity: 11, distance: 20, highOnly: true },
  // Pop-Up Shop local maker warm light (x: -14..-2, z: -24..-4)
  { id: 'popup-main', position: [-8, PODIUM_ELEVATION + 4.8, -14], color: '#ffda9e', baseIntensity: 13, distance: 20, highOnly: true },
  // The Huddle community stage wash (x: -2..+14, z: -24..-4)
  { id: 'huddle-stage', position: [6, PODIUM_ELEVATION + 5.4, -16], color: '#bcd8ff', baseIntensity: 16, distance: 24 },
  // Café @ Mountain View & Elevated Outdoor Patio cozy amber glow (x: +14..+46, z: -24..+4)
  { id: 'cafe-main', position: [26, PODIUM_ELEVATION + 4.8, -14], color: '#ffcc80', baseIntensity: 18, distance: 26 },
  { id: 'cafe-patio', position: [36, PODIUM_ELEVATION + 3.6, -2], color: '#ffd591', baseIntensity: 12, distance: 22, highOnly: true },
  // Joaquin Road crosswalk & street corridor glow (z: 12..23)
  { id: 'joaquin-west', position: [-23, 4.2, 17.5], color: '#ffdca8', baseIntensity: 10, distance: 24 },
  { id: 'joaquin-east', position: [23, 4.2, 17.5], color: '#ffdca8', baseIntensity: 10, distance: 24, highOnly: true },
  // Outdoor Art Plaza sculpture accent glow (z: 26..66: The Orb & Halo knoll)
  { id: 'plaza-orb', position: [-10, 5.2, 38], color: '#ffe2b5', baseIntensity: 12, distance: 26 },
  { id: 'plaza-halo', position: [30, 4.8, 52], color: '#d6e6ff', baseIntensity: 12, distance: 24, highOnly: true },
];

/**
 * Lightweight procedural WebAudio ambience (gentle outdoor breeze / indoor room tone).
 * Only initializes AudioContext when user enables audio in the HUD.
 */
function useProceduralAmbience() {
  const audioEnabled = useAppStore((s) => s.audioEnabled);
  const audioVolume = useAppStore((s) => s.audioVolume);
  const currentLocation = useAppStore((s) => s.currentLocation);
  const timeOfDay = useAppStore((s) => s.timeOfDay);

  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);

  useEffect(() => {
    if (!audioEnabled) {
      if (ctxRef.current && ctxRef.current.state === 'running') {
        void ctxRef.current.suspend();
      }
      return;
    }

    if (!ctxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);

      // Soft pink-ish noise for pleasant California breeze / room air
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        output[i] = (b0 + b1 + b2 + white * 0.015) * 0.35;
      }

      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.7;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0;

      source.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);
      source.start();

      ctxRef.current = ctx;
      filterRef.current = filter;
      masterGainRef.current = masterGain;
    }

    if (ctxRef.current.state === 'suspended') {
      void ctxRef.current.resume();
    }
  }, [audioEnabled]);

  useEffect(() => {
    const ctx = ctxRef.current;
    const gain = masterGainRef.current;
    const filter = filterRef.current;
    if (!ctx || !gain || !filter) return;

    const isIndoors =
      currentLocation === 'store' ||
      currentLocation === 'cafe' ||
      currentLocation === 'huddle' ||
      currentLocation === 'popup' ||
      currentLocation === 'entrance';

    const targetFreq = isIndoors ? 280 : timeOfDay === 'night' ? 340 : 540;
    const targetGain = audioEnabled ? audioVolume * (isIndoors ? 0.14 : 0.2) : 0;

    filter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.4);
    gain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.35);
  }, [audioEnabled, audioVolume, currentLocation, timeOfDay]);

  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        void ctxRef.current.close();
        ctxRef.current = null;
      }
    };
  }, []);
}

export const AtmosphereAndLighting: React.FC = () => {
  const timeOfDay = useAppStore((s) => s.timeOfDay);
  const graphicsQuality = useAppStore((s) => s.graphicsQuality);
  const { scene, gl } = useThree();

  useProceduralAmbience();

  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const fillLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const starsMatRef = useRef<THREE.PointsMaterial>(null);
  const moonGroupRef = useRef<THREE.Group>(null);
  const moonDiscMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const moonHaloMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const archLightRefs = useRef<(THREE.PointLight | null)[]>([]);

  // Smoothly interpolated state
  const currentRef = useRef({
    sunPos: new THREE.Vector3(...ATMOSPHERE_PRESETS.afternoon.sunPosition),
    sunColor: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.sunColor),
    sunIntensity: ATMOSPHERE_PRESETS.afternoon.sunIntensity,
    fillColor: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.fillColor),
    fillIntensity: ATMOSPHERE_PRESETS.afternoon.fillIntensity,
    hemiSky: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.hemiSky),
    hemiGround: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.hemiGround),
    hemiIntensity: ATMOSPHERE_PRESETS.afternoon.hemiIntensity,
    ambientColor: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.ambientColor),
    ambientIntensity: ATMOSPHERE_PRESETS.afternoon.ambientIntensity,
    fogColor: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.fogColor),
    fogNear: ATMOSPHERE_PRESETS.afternoon.fogNear,
    fogFar: ATMOSPHERE_PRESETS.afternoon.fogFar,
    skyZenith: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.skyZenith),
    skyHorizon: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.skyHorizon),
    skyGround: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.skyGround),
    sunGlowColor: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.sunGlowColor),
    sunGlowStrength: ATMOSPHERE_PRESETS.afternoon.sunGlowStrength,
    nightFactor: ATMOSPHERE_PRESETS.afternoon.nightFactor,
    interiorGlow: ATMOSPHERE_PRESETS.afternoon.interiorGlow,
    exposure: ATMOSPHERE_PRESETS.afternoon.exposure,
  });

  // Reusable target colors to avoid per-frame allocations
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const tmpVec = useMemo(() => new THREE.Vector3(), []);

  // Procedural sky shader uniforms
  const skyUniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.skyZenith) },
      uHorizon: { value: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.skyHorizon) },
      uGround: { value: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.skyGround) },
      uSunDir: { value: new THREE.Vector3(...ATMOSPHERE_PRESETS.afternoon.sunPosition).normalize() },
      uSunGlowColor: { value: new THREE.Color(ATMOSPHERE_PRESETS.afternoon.sunGlowColor) },
      uSunGlowStrength: { value: ATMOSPHERE_PRESETS.afternoon.sunGlowStrength },
    }),
    []
  );

  // Starfield geometry (upper hemisphere)
  const starGeometry = useMemo(() => {
    const count = 1100;
    const positions = new Float32Array(count * 3);
    const radius = 265;
    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      // Bias stars above horizon (phi from 0 to ~82 degrees)
      const phi = Math.acos(1 - v * 0.88);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi);
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      starGeometry.dispose();
    };
  }, [starGeometry]);

  // Attach scene fog once and update in useFrame
  useEffect(() => {
    const preset = ATMOSPHERE_PRESETS[useAppStore.getState().timeOfDay];
    const fog = new THREE.Fog(preset.fogColor, preset.fogNear, preset.fogFar);
    scene.fog = fog;
    scene.background = new THREE.Color(preset.fogColor);
    return () => {
      scene.fog = null;
    };
  }, [scene]);

  const shadowMapSize =
    graphicsQuality === 'low' ? 1024 : graphicsQuality === 'medium' ? 2048 : 4096;

  const activeArchLights = useMemo(() => {
    if (graphicsQuality === 'low') {
      return ARCHITECTURAL_LIGHTS.filter((l) => !l.highOnly).slice(0, 4);
    }
    if (graphicsQuality === 'medium') {
      return ARCHITECTURAL_LIGHTS.filter((l) => !l.highOnly);
    }
    return ARCHITECTURAL_LIGHTS;
  }, [graphicsQuality]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const alpha = 1 - Math.exp(-delta * 2.6);
    const target = ATMOSPHERE_PRESETS[timeOfDay];
    const cur = currentRef.current;

    tmpVec.set(...target.sunPosition);
    cur.sunPos.lerp(tmpVec, alpha);

    cur.sunColor.lerp(tmpColor.set(target.sunColor), alpha);
    cur.sunIntensity = THREE.MathUtils.lerp(cur.sunIntensity, target.sunIntensity, alpha);

    cur.fillColor.lerp(tmpColor.set(target.fillColor), alpha);
    cur.fillIntensity = THREE.MathUtils.lerp(cur.fillIntensity, target.fillIntensity, alpha);

    cur.hemiSky.lerp(tmpColor.set(target.hemiSky), alpha);
    cur.hemiGround.lerp(tmpColor.set(target.hemiGround), alpha);
    cur.hemiIntensity = THREE.MathUtils.lerp(cur.hemiIntensity, target.hemiIntensity, alpha);

    cur.ambientColor.lerp(tmpColor.set(target.ambientColor), alpha);
    cur.ambientIntensity = THREE.MathUtils.lerp(cur.ambientIntensity, target.ambientIntensity, alpha);

    cur.fogColor.lerp(tmpColor.set(target.fogColor), alpha);
    cur.fogNear = THREE.MathUtils.lerp(cur.fogNear, target.fogNear, alpha);
    cur.fogFar = THREE.MathUtils.lerp(cur.fogFar, target.fogFar, alpha);

    cur.skyZenith.lerp(tmpColor.set(target.skyZenith), alpha);
    cur.skyHorizon.lerp(tmpColor.set(target.skyHorizon), alpha);
    cur.skyGround.lerp(tmpColor.set(target.skyGround), alpha);
    cur.sunGlowColor.lerp(tmpColor.set(target.sunGlowColor), alpha);
    cur.sunGlowStrength = THREE.MathUtils.lerp(cur.sunGlowStrength, target.sunGlowStrength, alpha);

    cur.nightFactor = THREE.MathUtils.lerp(cur.nightFactor, target.nightFactor, alpha);
    cur.interiorGlow = THREE.MathUtils.lerp(cur.interiorGlow, target.interiorGlow, alpha);
    cur.exposure = THREE.MathUtils.lerp(cur.exposure, target.exposure, alpha);

    // Apply to lights
    if (sunLightRef.current) {
      sunLightRef.current.position.copy(cur.sunPos);
      sunLightRef.current.color.copy(cur.sunColor);
      sunLightRef.current.intensity = cur.sunIntensity;
    }

    if (fillLightRef.current) {
      fillLightRef.current.position.set(-cur.sunPos.x * 0.7, Math.max(20, cur.sunPos.y * 0.55), -cur.sunPos.z * 0.7);
      fillLightRef.current.color.copy(cur.fillColor);
      fillLightRef.current.intensity = cur.fillIntensity;
    }

    if (hemiLightRef.current) {
      hemiLightRef.current.color.copy(cur.hemiSky);
      hemiLightRef.current.groundColor.copy(cur.hemiGround);
      hemiLightRef.current.intensity = cur.hemiIntensity;
    }

    if (ambientLightRef.current) {
      ambientLightRef.current.color.copy(cur.ambientColor);
      ambientLightRef.current.intensity = cur.ambientIntensity;
    }

    // Apply to fog & renderer exposure
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(cur.fogColor);
      scene.fog.near = cur.fogNear;
      scene.fog.far = cur.fogFar;
    }
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(cur.fogColor);
    }
    gl.toneMappingExposure = cur.exposure;

    // Apply to procedural sky shader
    skyUniforms.uZenith.value.copy(cur.skyZenith);
    skyUniforms.uHorizon.value.copy(cur.skyHorizon);
    skyUniforms.uGround.value.copy(cur.skyGround);
    skyUniforms.uSunDir.value.copy(cur.sunPos).normalize();
    skyUniforms.uSunGlowColor.value.copy(cur.sunGlowColor);
    skyUniforms.uSunGlowStrength.value = cur.sunGlowStrength;

    // Stars & Moon fade in smoothly at sunset & night
    const starOpacity = THREE.MathUtils.smoothstep(cur.nightFactor, 0.35, 0.92);
    if (starsMatRef.current) {
      starsMatRef.current.opacity = starOpacity * 0.9;
    }
    if (moonGroupRef.current) {
      moonGroupRef.current.visible = starOpacity > 0.02;
    }
    if (moonDiscMatRef.current) {
      moonDiscMatRef.current.opacity = starOpacity * 0.95;
    }
    if (moonHaloMatRef.current) {
      moonHaloMatRef.current.opacity = starOpacity * 0.28;
    }

    // Dynamic architectural interior & plaza warm lights
    for (let i = 0; i < activeArchLights.length; i++) {
      const light = archLightRefs.current[i];
      if (!light) continue;
      light.intensity = activeArchLights[i].baseIntensity * cur.interiorGlow;
    }
  });

  const envPreset = ATMOSPHERE_PRESETS[timeOfDay];

  return (
    <group name="atmosphere-and-lighting">
      {/* Procedural Sky Dome (well inside camera far=400) */}
      <mesh name="procedural-sky-dome" scale={[280, 280, 280]} frustumCulled={false}>
        <sphereGeometry args={[1, 32, 24]} />
        <shaderMaterial
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Starry Night Sky */}
      <points name="night-starfield" geometry={starGeometry} frustumCulled={false}>
        <pointsMaterial
          ref={starsMatRef}
          color="#dceaff"
          size={1.35}
          sizeAttenuation
          transparent
          opacity={0}
          depthWrite={false}
          fog={false}
        />
      </points>

      {/* Moon Disc & Soft Glow Halo */}
      <group ref={moonGroupRef} position={[-110, 138, -100]} visible={false}>
        <mesh>
          <sphereGeometry args={[7.5, 24, 24]} />
          <meshBasicMaterial
            ref={moonDiscMatRef}
            color="#eef5ff"
            transparent
            opacity={0}
            fog={false}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[15, 20, 20]} />
          <meshBasicMaterial
            ref={moonHaloMatRef}
            color="#8ab4f8"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      </group>

      {/* Procedural IBL Environment for glass facades & dichroic art (zero network fetches) */}
      <Environment key={timeOfDay} resolution={128} frames={1}>
        <Lightformer
          form="ring"
          intensity={timeOfDay === 'night' ? 0.55 : 1.4}
          position={[0, 12, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={24}
          color={envPreset.hemiSky}
        />
        <Lightformer
          form="circle"
          intensity={timeOfDay === 'night' ? 0.7 : 2.6}
          position={envPreset.sunPosition}
          scale={14}
          color={envPreset.sunColor}
        />
        <Lightformer
          form="rect"
          intensity={timeOfDay === 'night' ? 0.35 : 0.9}
          position={[0, -6, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[30, 30, 1]}
          color={envPreset.hemiGround}
        />
        <Lightformer
          form="rect"
          intensity={timeOfDay === 'sunset' || timeOfDay === 'golden-hour' ? 1.8 : 0.75}
          position={[-20, 4, 10]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[26, 6, 1]}
          color={envPreset.skyHorizon}
        />
      </Environment>

      {/* Primary Sun / Moon Directional Light */}
      <directionalLight
        ref={sunLightRef}
        position={ATMOSPHERE_PRESETS.afternoon.sunPosition}
        intensity={ATMOSPHERE_PRESETS.afternoon.sunIntensity}
        color={ATMOSPHERE_PRESETS.afternoon.sunColor}
        castShadow={graphicsQuality !== 'low'}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-left={-78}
        shadow-camera-right={78}
        shadow-camera-top={78}
        shadow-camera-bottom={-78}
        shadow-camera-near={5}
        shadow-camera-far={240}
        shadow-bias={-0.00035}
        shadow-normalBias={0.04}
      />

      {/* Subtle Opposite Bounce Fill Light */}
      <directionalLight
        ref={fillLightRef}
        position={[-30, 45, -28]}
        intensity={ATMOSPHERE_PRESETS.afternoon.fillIntensity}
        color={ATMOSPHERE_PRESETS.afternoon.fillColor}
      />

      {/* Hemisphere & Ambient Base Fill */}
      <hemisphereLight
        ref={hemiLightRef}
        args={[
          ATMOSPHERE_PRESETS.afternoon.hemiSky,
          ATMOSPHERE_PRESETS.afternoon.hemiGround,
          ATMOSPHERE_PRESETS.afternoon.hemiIntensity,
        ]}
      />
      <ambientLight
        ref={ambientLightRef}
        color={ATMOSPHERE_PRESETS.afternoon.ambientColor}
        intensity={ATMOSPHERE_PRESETS.afternoon.ambientIntensity}
      />

      {/* Dynamic Architectural Interior & Plaza Lighting */}
      <group name="architectural-evening-lights">
        {activeArchLights.map((lightDef, idx) => (
          <pointLight
            key={lightDef.id}
            ref={(el) => {
              archLightRefs.current[idx] = el;
            }}
            position={lightDef.position}
            color={lightDef.color}
            intensity={0}
            distance={lightDef.distance}
            decay={2}
          />
        ))}
      </group>
    </group>
  );
};

export default AtmosphereAndLighting;
