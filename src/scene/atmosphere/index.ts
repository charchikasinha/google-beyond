import * as THREE from 'three';
import type {
  GraphicsQuality,
  SceneModuleContext,
  SceneModuleResult,
  TimeOfDay,
  WorldFrameState,
} from '../../types/world';
import {
  getAtmospherePreset,
  resolveAtmosphereKey,
  sphericalToDirection,
  type AtmospherePreset,
  type AtmosphereTimeKey,
} from './presets';
import { createSkyDome } from './skyDome';
import { createCaliforniaClouds } from './clouds';
import { createLightingRig } from './lighting';

interface MutableAtmosphereState {
  sunAzimuth: number;
  sunElevation: number;
  moonAzimuth: number;
  moonElevation: number;

  keyLightIntensity: number;
  fillLightIntensity: number;
  hemiIntensity: number;
  fogDensity: number;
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
 * Dynamic Mountain View California Atmosphere, Sky Dome, Clouds & Lighting Module.
 * Smoothly interpolates across all 5 Times of Day (morning, afternoon, golden-hour,
 * sunset, night) with zero per-frame allocations.
 */
export function buildAtmosphereModule(ctx: SceneModuleContext): SceneModuleResult {
  const group = new THREE.Group();
  group.name = 'atmosphere-module';

  const sky = createSkyDome();
  const clouds = createCaliforniaClouds();
  const lighting = createLightingRig();

  group.add(sky.mesh, clouds.mesh, lighting.group);

  // Pre-allocated target colors & vectors (zero GC in update loop)
  const tgtZenith = new THREE.Color();
  const tgtMidSky = new THREE.Color();
  const tgtHorizon = new THREE.Color();
  const tgtSunGlow = new THREE.Color();
  const tgtGroundBounce = new THREE.Color();
  const tgtMtnNear = new THREE.Color();
  const tgtMtnFar = new THREE.Color();
  const tgtKeyLight = new THREE.Color();
  const tgtFillLight = new THREE.Color();
  const tgtHemiSky = new THREE.Color();
  const tgtHemiGround = new THREE.Color();
  const tgtFog = new THREE.Color();
  const tgtCloudLit = new THREE.Color();
  const tgtCloudShadow = new THREE.Color();
  const tgtCloudRim = new THREE.Color();

  const curSunDir = new THREE.Vector3();
  const curMoonDir = new THREE.Vector3();
  const curKeyDir = new THREE.Vector3();
  const tgtKeyDir = new THREE.Vector3();

  let activeKey: AtmosphereTimeKey = resolveAtmosphereKey(ctx.getTimeOfDay());
  let targetPreset: AtmospherePreset = getAtmospherePreset(activeKey);

  const cur: MutableAtmosphereState = {
    sunAzimuth: targetPreset.sunAzimuthDeg,
    sunElevation: targetPreset.sunElevationDeg,
    moonAzimuth: targetPreset.moonAzimuthDeg,
    moonElevation: targetPreset.moonElevationDeg,
    keyLightIntensity: targetPreset.keyLightIntensity,
    fillLightIntensity: targetPreset.fillLightIntensity,
    hemiIntensity: targetPreset.hemiIntensity,
    fogDensity: targetPreset.fogDensity,
    cloudOpacity: targetPreset.cloudOpacity,
    starVisibility: targetPreset.starVisibility,
    moonVisibility: targetPreset.moonVisibility,
    sunDiscVisibility: targetPreset.sunDiscVisibility,
    nightFactor: targetPreset.nightFactor,
    interiorGlowFactor: targetPreset.interiorGlowFactor,
    exposure: targetPreset.exposure,
    envIntensity: targetPreset.envIntensity,
  };

  function loadTargetColors(preset: AtmospherePreset): void {
    tgtZenith.set(preset.zenithColor);
    tgtMidSky.set(preset.midSkyColor);
    tgtHorizon.set(preset.horizonColor);
    tgtSunGlow.set(preset.sunGlowColor);
    tgtGroundBounce.set(preset.groundBounceColor);
    tgtMtnNear.set(preset.mountainNearColor);
    tgtMtnFar.set(preset.mountainFarColor);
    tgtKeyLight.set(preset.keyLightColor);
    tgtFillLight.set(preset.fillLightColor);
    tgtHemiSky.set(preset.hemiSkyColor);
    tgtHemiGround.set(preset.hemiGroundColor);
    tgtFog.set(preset.fogColor);
    tgtCloudLit.set(preset.cloudLitColor);
    tgtCloudShadow.set(preset.cloudShadowColor);
    tgtCloudRim.set(preset.cloudRimColor);
  }

  function applyStateToScene(elapsed: number): void {
    sphericalToDirection(cur.sunAzimuth, cur.sunElevation, curSunDir);
    sphericalToDirection(cur.moonAzimuth, cur.moonElevation, curMoonDir);

    // Choose sun direction by day, smoothly blending toward moon direction at night
    const moonDominance = THREE.MathUtils.smoothstep(cur.nightFactor, 0.58, 0.9);
    tgtKeyDir.copy(curSunDir).lerp(curMoonDir, moonDominance);
    if (tgtKeyDir.lengthSq() < 0.0001) {
      tgtKeyDir.set(0, 1, 0);
    } else {
      tgtKeyDir.normalize();
    }
    curKeyDir.copy(tgtKeyDir);

    // Sky uniforms
    sky.uniforms.uSunDir.value.copy(curSunDir);
    sky.uniforms.uMoonDir.value.copy(curMoonDir);
    sky.uniforms.uTime.value = elapsed;
    sky.uniforms.uStarVisibility.value = cur.starVisibility;
    sky.uniforms.uMoonVisibility.value = cur.moonVisibility;
    sky.uniforms.uSunDiscVisibility.value = cur.sunDiscVisibility;
    sky.uniforms.uNightFactor.value = cur.nightFactor;

    // Cloud uniforms
    clouds.uniforms.uSunDir.value.copy(curKeyDir);
    clouds.uniforms.uOpacity.value = cur.cloudOpacity;
    clouds.uniforms.uTime.value = elapsed;

    // Lights
    lighting.setKeyDirection(curKeyDir);
    lighting.keyLight.intensity = cur.keyLightIntensity;
    lighting.fillLight.intensity = cur.fillLightIntensity;
    lighting.hemiLight.intensity = cur.hemiIntensity;
    lighting.setInteriorGlow(cur.interiorGlowFactor, elapsed);

    // Fog, background, IBL environment intensity, exposure
    if (ctx.scene.fog instanceof THREE.FogExp2) {
      ctx.scene.fog.density = cur.fogDensity;
    }
    ctx.scene.environmentIntensity = cur.envIntensity;
    ctx.renderer.toneMappingExposure = cur.exposure;
  }

  function snapToPreset(preset: AtmospherePreset): void {
    loadTargetColors(preset);

    cur.sunAzimuth = preset.sunAzimuthDeg;
    cur.sunElevation = preset.sunElevationDeg;
    cur.moonAzimuth = preset.moonAzimuthDeg;
    cur.moonElevation = preset.moonElevationDeg;
    cur.keyLightIntensity = preset.keyLightIntensity;
    cur.fillLightIntensity = preset.fillLightIntensity;
    cur.hemiIntensity = preset.hemiIntensity;
    cur.fogDensity = preset.fogDensity;
    cur.cloudOpacity = preset.cloudOpacity;
    cur.starVisibility = preset.starVisibility;
    cur.moonVisibility = preset.moonVisibility;
    cur.sunDiscVisibility = preset.sunDiscVisibility;
    cur.nightFactor = preset.nightFactor;
    cur.interiorGlowFactor = preset.interiorGlowFactor;
    cur.exposure = preset.exposure;
    cur.envIntensity = preset.envIntensity;

    sky.uniforms.uZenithColor.value.copy(tgtZenith);
    sky.uniforms.uMidSkyColor.value.copy(tgtMidSky);
    sky.uniforms.uHorizonColor.value.copy(tgtHorizon);
    sky.uniforms.uSunGlowColor.value.copy(tgtSunGlow);
    sky.uniforms.uGroundBounceColor.value.copy(tgtGroundBounce);
    sky.uniforms.uMountainNearColor.value.copy(tgtMtnNear);
    sky.uniforms.uMountainFarColor.value.copy(tgtMtnFar);

    clouds.uniforms.uLitColor.value.copy(tgtCloudLit);
    clouds.uniforms.uShadowColor.value.copy(tgtCloudShadow);
    clouds.uniforms.uRimColor.value.copy(tgtCloudRim);
    clouds.uniforms.uHorizonColor.value.copy(tgtHorizon);

    lighting.keyLight.color.copy(tgtKeyLight);
    lighting.fillLight.color.copy(tgtFillLight);
    lighting.hemiLight.color.copy(tgtHemiSky);
    lighting.hemiLight.groundColor.copy(tgtHemiGround);

    if (ctx.scene.fog instanceof THREE.FogExp2) {
      ctx.scene.fog.color.copy(tgtFog);
    }
    if (ctx.scene.background instanceof THREE.Color) {
      ctx.scene.background.copy(tgtFog);
    }

    applyStateToScene(0);
  }

  // Initialize cleanly at current store time & graphics quality
  snapToPreset(targetPreset);
  clouds.setQuality(ctx.getGraphicsQuality());
  lighting.setQuality(ctx.getGraphicsQuality());

  const onTimeOfDayChange = (time: TimeOfDay) => {
    const nextKey = resolveAtmosphereKey(time);
    if (nextKey !== activeKey) {
      activeKey = nextKey;
      targetPreset = getAtmospherePreset(nextKey);
      loadTargetColors(targetPreset);
    }
  };

  const onGraphicsQualityChange = (quality: GraphicsQuality) => {
    clouds.setQuality(quality);
    lighting.setQuality(quality);
  };

  const update = (dt: number, elapsed: number, state: WorldFrameState) => {
    // Sync target preset in case time changed outside callback
    const desiredKey = resolveAtmosphereKey(state.timeOfDay);
    if (desiredKey !== activeKey) {
      activeKey = desiredKey;
      targetPreset = getAtmospherePreset(desiredKey);
      loadTargetColors(targetPreset);
    }

    // Smooth exponential interpolation (frame-rate independent)
    const alpha = 1 - Math.exp(-Math.max(0.001, dt) * 2.8);

    cur.sunAzimuth = THREE.MathUtils.lerp(cur.sunAzimuth, targetPreset.sunAzimuthDeg, alpha);
    cur.sunElevation = THREE.MathUtils.lerp(cur.sunElevation, targetPreset.sunElevationDeg, alpha);
    cur.moonAzimuth = THREE.MathUtils.lerp(cur.moonAzimuth, targetPreset.moonAzimuthDeg, alpha);
    cur.moonElevation = THREE.MathUtils.lerp(cur.moonElevation, targetPreset.moonElevationDeg, alpha);

    cur.keyLightIntensity = THREE.MathUtils.lerp(cur.keyLightIntensity, targetPreset.keyLightIntensity, alpha);
    cur.fillLightIntensity = THREE.MathUtils.lerp(cur.fillLightIntensity, targetPreset.fillLightIntensity, alpha);
    cur.hemiIntensity = THREE.MathUtils.lerp(cur.hemiIntensity, targetPreset.hemiIntensity, alpha);
    cur.fogDensity = THREE.MathUtils.lerp(cur.fogDensity, targetPreset.fogDensity, alpha);
    cur.cloudOpacity = THREE.MathUtils.lerp(cur.cloudOpacity, targetPreset.cloudOpacity, alpha);
    cur.starVisibility = THREE.MathUtils.lerp(cur.starVisibility, targetPreset.starVisibility, alpha);
    cur.moonVisibility = THREE.MathUtils.lerp(cur.moonVisibility, targetPreset.moonVisibility, alpha);
    cur.sunDiscVisibility = THREE.MathUtils.lerp(cur.sunDiscVisibility, targetPreset.sunDiscVisibility, alpha);
    cur.nightFactor = THREE.MathUtils.lerp(cur.nightFactor, targetPreset.nightFactor, alpha);
    cur.interiorGlowFactor = THREE.MathUtils.lerp(cur.interiorGlowFactor, targetPreset.interiorGlowFactor, alpha);
    cur.exposure = THREE.MathUtils.lerp(cur.exposure, targetPreset.exposure, alpha);
    cur.envIntensity = THREE.MathUtils.lerp(cur.envIntensity, targetPreset.envIntensity, alpha);

    // Smooth color lerps (mutating existing Color objects in place)
    sky.uniforms.uZenithColor.value.lerp(tgtZenith, alpha);
    sky.uniforms.uMidSkyColor.value.lerp(tgtMidSky, alpha);
    sky.uniforms.uHorizonColor.value.lerp(tgtHorizon, alpha);
    sky.uniforms.uSunGlowColor.value.lerp(tgtSunGlow, alpha);
    sky.uniforms.uGroundBounceColor.value.lerp(tgtGroundBounce, alpha);
    sky.uniforms.uMountainNearColor.value.lerp(tgtMtnNear, alpha);
    sky.uniforms.uMountainFarColor.value.lerp(tgtMtnFar, alpha);

    clouds.uniforms.uLitColor.value.lerp(tgtCloudLit, alpha);
    clouds.uniforms.uShadowColor.value.lerp(tgtCloudShadow, alpha);
    clouds.uniforms.uRimColor.value.lerp(tgtCloudRim, alpha);
    clouds.uniforms.uHorizonColor.value.lerp(tgtHorizon, alpha);

    lighting.keyLight.color.lerp(tgtKeyLight, alpha);
    lighting.fillLight.color.lerp(tgtFillLight, alpha);
    lighting.hemiLight.color.lerp(tgtHemiSky, alpha);
    lighting.hemiLight.groundColor.lerp(tgtHemiGround, alpha);

    if (ctx.scene.fog instanceof THREE.FogExp2) {
      ctx.scene.fog.color.lerp(tgtFog, alpha);
    }
    if (ctx.scene.background instanceof THREE.Color) {
      ctx.scene.background.lerp(tgtFog, alpha);
    }

    // Anchor sky dome & cloud wrap center smoothly to camera XZ
    sky.followCamera(state.cameraPosition);
    clouds.uniforms.uCameraXZ.value.set(state.cameraPosition.x, state.cameraPosition.z);

    applyStateToScene(elapsed);
  };

  return {
    name: 'atmosphere',
    group,
    update,
    onTimeOfDayChange,
    onGraphicsQualityChange,
    dispose: () => {
      sky.dispose();
      clouds.dispose();
      lighting.dispose();
      group.clear();
    },
  };
}
