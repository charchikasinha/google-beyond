import * as THREE from 'three';
import type { TimeOfDay } from '../../types/world';

export type AtmosphereTimeKey =
  | 'morning'
  | 'midday'
  | 'afternoon'
  | 'golden-hour'
  | 'sunset'
  | 'twilight'
  | 'night';

export interface AtmospherePreset {
  /** Sun sky azimuth in degrees (0=North -Z, 90=East +X, 180=South +Z, 270=West -X) */
  sunAzimuthDeg: number;
  /** Sun elevation above horizon in degrees (negative when below horizon) */
  sunElevationDeg: number;
  /** Moon azimuth in degrees */
  moonAzimuthDeg: number;
  /** Moon elevation in degrees */
  moonElevationDeg: number;

  zenithColor: string;
  midSkyColor: string;
  horizonColor: string;
  sunGlowColor: string;
  groundBounceColor: string;
  mountainNearColor: string;
  mountainFarColor: string;

  /** Active key directional light (sun by day, silvery moonlight by twilight/night) */
  keyLightColor: string;
  keyLightIntensity: number;
  /** Secondary non-shadow architectural bounce fill light */
  fillLightColor: string;
  fillLightIntensity: number;

  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;

  fogColor: string;
  fogDensity: number;

  cloudLitColor: string;
  cloudShadowColor: string;
  cloudRimColor: string;
  cloudOpacity: number;

  starVisibility: number;
  moonVisibility: number;
  sunDiscVisibility: number;
  nightFactor: number;
  interiorGlowFactor: number;

  exposure: number;
  envIntensity: number;
}

/**
 * Physically tuned Mountain View, California (37.4°N) atmospheric presets.
 * Supports both the canonical 4-state TimeOfDay union ('morning', 'midday',
 * 'golden-hour', 'twilight') and extended names ('afternoon', 'sunset', 'night').
 */
export const ATMOSPHERE_PRESETS: Record<AtmosphereTimeKey, AtmospherePreset> = {
  morning: {
    sunAzimuthDeg: 118,
    sunElevationDeg: 25,
    moonAzimuthDeg: 295,
    moonElevationDeg: 22,
    zenithColor: '#3d7dc4',
    midSkyColor: '#84b9e8',
    horizonColor: '#f6e0ca',
    sunGlowColor: '#fff0cc',
    groundBounceColor: '#d9cbb9',
    mountainNearColor: '#839cb6',
    mountainFarColor: '#afc4d9',
    keyLightColor: '#fff1d6',
    keyLightIntensity: 2.35,
    fillLightColor: '#b7d7f7',
    fillLightIntensity: 0.42,
    hemiSkyColor: '#c9e4ff',
    hemiGroundColor: '#bba993',
    hemiIntensity: 0.86,
    fogColor: '#dce6ef',
    fogDensity: 0.0036,
    cloudLitColor: '#fffaf2',
    cloudShadowColor: '#b9cce0',
    cloudRimColor: '#ffe8bd',
    cloudOpacity: 0.78,
    starVisibility: 0.0,
    moonVisibility: 0.04,
    sunDiscVisibility: 1.0,
    nightFactor: 0.0,
    interiorGlowFactor: 0.08,
    exposure: 1.06,
    envIntensity: 0.88,
  },

  midday: {
    sunAzimuthDeg: 196,
    sunElevationDeg: 58,
    moonAzimuthDeg: 110,
    moonElevationDeg: -20,
    zenithColor: '#1f64b8',
    midSkyColor: '#60a6e2',
    horizonColor: '#d7eaf8',
    sunGlowColor: '#fff9e6',
    groundBounceColor: '#d7cfc2',
    mountainNearColor: '#5c7894',
    mountainFarColor: '#8ba8c4',
    keyLightColor: '#fff9ee',
    keyLightIntensity: 2.85,
    fillLightColor: '#b5d6fa',
    fillLightIntensity: 0.48,
    hemiSkyColor: '#d4ebff',
    hemiGroundColor: '#c4b8a6',
    hemiIntensity: 0.94,
    fogColor: '#d2e4f4',
    fogDensity: 0.0026,
    cloudLitColor: '#ffffff',
    cloudShadowColor: '#c2d5e8',
    cloudRimColor: '#fffdf5',
    cloudOpacity: 0.82,
    starVisibility: 0.0,
    moonVisibility: 0.0,
    sunDiscVisibility: 1.0,
    nightFactor: 0.0,
    interiorGlowFactor: 0.0,
    exposure: 1.1,
    envIntensity: 1.0,
  },

  afternoon: {
    sunAzimuthDeg: 222,
    sunElevationDeg: 44,
    moonAzimuthDeg: 95,
    moonElevationDeg: -10,
    zenithColor: '#2d72c2',
    midSkyColor: '#72b1e6',
    horizonColor: '#e4edf5',
    sunGlowColor: '#fff4d6',
    groundBounceColor: '#d8cbb8',
    mountainNearColor: '#7d98b2',
    mountainFarColor: '#aac1d6',
    keyLightColor: '#fff4df',
    keyLightIntensity: 2.7,
    fillLightColor: '#bad6f4',
    fillLightIntensity: 0.45,
    hemiSkyColor: '#d2e7fc',
    hemiGroundColor: '#c1b29d',
    hemiIntensity: 0.9,
    fogColor: '#d8e4ef',
    fogDensity: 0.0029,
    cloudLitColor: '#fffdf8',
    cloudShadowColor: '#bfd0e2',
    cloudRimColor: '#fff3d6',
    cloudOpacity: 0.8,
    starVisibility: 0.0,
    moonVisibility: 0.0,
    sunDiscVisibility: 1.0,
    nightFactor: 0.0,
    interiorGlowFactor: 0.02,
    exposure: 1.09,
    envIntensity: 0.95,
  },

  'golden-hour': {
    sunAzimuthDeg: 248,
    sunElevationDeg: 13.5,
    moonAzimuthDeg: 118,
    moonElevationDeg: 18,
    zenithColor: '#386aad',
    midSkyColor: '#b98f88',
    horizonColor: '#ffba73',
    sunGlowColor: '#ffd98e',
    groundBounceColor: '#b8947a',
    mountainNearColor: '#6b607a',
    mountainFarColor: '#a4878f',
    keyLightColor: '#ffbf75',
    keyLightIntensity: 2.55,
    fillLightColor: '#9db4db',
    fillLightIntensity: 0.45,
    hemiSkyColor: '#f7c598',
    hemiGroundColor: '#8c725e',
    hemiIntensity: 0.78,
    fogColor: '#e6b691',
    fogDensity: 0.0034,
    cloudLitColor: '#ffdda6',
    cloudShadowColor: '#897896',
    cloudRimColor: '#ffecba',
    cloudOpacity: 0.82,
    starVisibility: 0.0,
    moonVisibility: 0.06,
    sunDiscVisibility: 1.0,
    nightFactor: 0.14,
    interiorGlowFactor: 0.45,
    exposure: 1.08,
    envIntensity: 0.74,
  },

  sunset: {
    sunAzimuthDeg: 260,
    sunElevationDeg: 3.2,
    moonAzimuthDeg: 125,
    moonElevationDeg: 28,
    zenithColor: '#16244c',
    midSkyColor: '#5c406d',
    horizonColor: '#eb7357',
    sunGlowColor: '#ffae63',
    groundBounceColor: '#59414a',
    mountainNearColor: '#241f38',
    mountainFarColor: '#4e3955',
    keyLightColor: '#ff8a57',
    keyLightIntensity: 1.65,
    fillLightColor: '#6e7db5',
    fillLightIntensity: 0.36,
    hemiSkyColor: '#b97782',
    hemiGroundColor: '#4f3f42',
    hemiIntensity: 0.56,
    fogColor: '#8f5f6d',
    fogDensity: 0.0044,
    cloudLitColor: '#ff9673',
    cloudShadowColor: '#3e3357',
    cloudRimColor: '#ffc480',
    cloudOpacity: 0.78,
    starVisibility: 0.52,
    moonVisibility: 0.55,
    sunDiscVisibility: 0.85,
    nightFactor: 0.6,
    interiorGlowFactor: 0.82,
    exposure: 1.0,
    envIntensity: 0.42,
  },

  twilight: {
    sunAzimuthDeg: 267,
    sunElevationDeg: -4.5,
    moonAzimuthDeg: 134,
    moonElevationDeg: 38,
    zenithColor: '#070e24',
    midSkyColor: '#18264c',
    horizonColor: '#583f63',
    sunGlowColor: '#e37758',
    groundBounceColor: '#1d2236',
    mountainNearColor: '#111528',
    mountainFarColor: '#252642',
    keyLightColor: '#9dbcf0',
    keyLightIntensity: 0.88,
    fillLightColor: '#5a70a8',
    fillLightIntensity: 0.3,
    hemiSkyColor: '#3a4e82',
    hemiGroundColor: '#2b272c',
    hemiIntensity: 0.44,
    fogColor: '#1e2742',
    fogDensity: 0.0045,
    cloudLitColor: '#5b6691',
    cloudShadowColor: '#161c33',
    cloudRimColor: '#d98a7a',
    cloudOpacity: 0.52,
    starVisibility: 0.92,
    moonVisibility: 0.95,
    sunDiscVisibility: 0.0,
    nightFactor: 0.92,
    interiorGlowFactor: 1.0,
    exposure: 0.98,
    envIntensity: 0.25,
  },

  night: {
    sunAzimuthDeg: 274,
    sunElevationDeg: -18,
    moonAzimuthDeg: 142,
    moonElevationDeg: 44,
    zenithColor: '#050b1c',
    midSkyColor: '#0f1c3b',
    horizonColor: '#223154',
    sunGlowColor: '#384870',
    groundBounceColor: '#121826',
    mountainNearColor: '#0d1324',
    mountainFarColor: '#1a243d',
    keyLightColor: '#8fb2eb',
    keyLightIntensity: 0.46,
    fillLightColor: '#3a4e7c',
    fillLightIntensity: 0.12,
    hemiSkyColor: '#23345e',
    hemiGroundColor: '#18171c',
    hemiIntensity: 0.22,
    fogColor: '#11192e',
    fogDensity: 0.0046,
    cloudLitColor: '#3c4c73',
    cloudShadowColor: '#10172b',
    cloudRimColor: '#8aa5d6',
    cloudOpacity: 0.36,
    starVisibility: 1.0,
    moonVisibility: 1.0,
    sunDiscVisibility: 0.0,
    nightFactor: 1.0,
    interiorGlowFactor: 1.0,
    exposure: 0.94,
    envIntensity: 0.14,
  },
};

export function resolveAtmosphereKey(time: TimeOfDay | string): AtmosphereTimeKey {
  if (time in ATMOSPHERE_PRESETS) {
    return time as AtmosphereTimeKey;
  }
  return 'midday';
}

export function getAtmospherePreset(time: TimeOfDay | string): AtmospherePreset {
  return ATMOSPHERE_PRESETS[resolveAtmosphereKey(time)];
}

/**
 * Converts (azimuthDeg, elevationDeg) into a normalized world-space direction vector.
 * Convention: North = -Z (0°), East = +X (90°), South = +Z (180°), West = -X (270°).
 * Writes into `out` to avoid any per-frame allocations.
 */
export function sphericalToDirection(
  azimuthDeg: number,
  elevationDeg: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const az = THREE.MathUtils.degToRad(azimuthDeg);
  const el = THREE.MathUtils.degToRad(elevationDeg);
  const cosEl = Math.cos(el);
  out.set(cosEl * Math.sin(az), Math.sin(el), -cosEl * Math.cos(az)).normalize();
  return out;
}
