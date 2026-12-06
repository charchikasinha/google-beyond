import * as THREE from 'three';

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;

  void main() {
    vWorldDir = normalize(position);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec3 vWorldDir;

  uniform vec3 uZenithColor;
  uniform vec3 uMidSkyColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunGlowColor;
  uniform vec3 uGroundBounceColor;
  uniform vec3 uMountainNearColor;
  uniform vec3 uMountainFarColor;

  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;

  uniform float uTime;
  uniform float uStarVisibility;
  uniform float uMoonVisibility;
  uniform float uSunDiscVisibility;
  uniform float uNightFactor;

  // Deterministic 2D hashes for seamless starfield & subtle mountain ridges
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  // Smooth 1D ridged wave for Santa Cruz Mountains & Diablo Range horizon profile
  float ridgeWave(float a) {
    float h = 0.0;
    h += 0.48 * sin(a * 2.0 + 0.4);
    h += 0.28 * sin(a * 5.0 - 1.1);
    h += 0.16 * (1.0 - abs(sin(a * 9.0 + 0.7)));
    h += 0.09 * sin(a * 17.0 + 2.3);
    h += 0.05 * (1.0 - abs(sin(a * 31.0 - 0.5)));
    return h * 0.5 + 0.5;
  }

  // Seamless cube-face projection for artifact-free spherical starfield
  vec3 starLayer(vec3 dir, float scale, float density, float baseSize, float time) {
    vec3 ad = abs(dir);
    vec2 uv;
    float faceId;
    if (ad.y >= ad.x && ad.y >= ad.z) {
      uv = dir.xz / max(ad.y, 0.0001);
      faceId = dir.y > 0.0 ? 1.0 : 2.0;
    } else if (ad.x >= ad.y && ad.x >= ad.z) {
      uv = dir.yz / max(ad.x, 0.0001);
      faceId = dir.x > 0.0 ? 3.0 : 4.0;
    } else {
      uv = dir.xy / max(ad.z, 0.0001);
      faceId = dir.z > 0.0 ? 5.0 : 6.0;
    }

    vec2 gridUv = uv * scale;
    vec2 cell = floor(gridUv);
    vec2 local = fract(gridUv) - 0.5;

    float rnd = hash21(cell + faceId * 71.37);
    if (rnd < density) {
      return vec3(0.0);
    }

    vec2 jitter = (hash22(cell + faceId * 31.7) - 0.5) * 0.68;
    float d = length(local - jitter);
    float mag = pow(fract(rnd * 37.9), 2.2);
    float radius = baseSize * (0.55 + 0.9 * mag);
    float core = smoothstep(radius, radius * 0.12, d);

    // Gentle per-star atmospheric scintillation
    float twinkleSpeed = 1.4 + fract(rnd * 19.3) * 3.2;
    float twinklePhase = rnd * 62.83;
    float twinkle = 0.72 + 0.28 * sin(time * twinkleSpeed + twinklePhase);

    // Subtle realistic star spectral tint (cool blue-white -> pure white -> pale gold)
    float temp = fract(rnd * 91.7);
    vec3 coolTint = vec3(0.76, 0.88, 1.0);
    vec3 warmTint = vec3(1.0, 0.91, 0.78);
    vec3 starTint = mix(coolTint, warmTint, temp);

    return starTint * core * twinkle * (0.45 + 1.15 * mag);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float elev = dir.y;

    // 1. Vertical sky atmospheric gradient
    float upperT = clamp(elev, 0.0, 1.0);
    float horizonBlend = pow(1.0 - upperT, 3.2);
    float midBlend = smoothstep(0.0, 0.34, upperT);
    float zenithBlend = smoothstep(0.16, 0.88, upperT);

    vec3 skyCol = mix(uHorizonColor, uMidSkyColor, midBlend);
    skyCol = mix(skyCol, uZenithColor, zenithBlend);

    // Below-horizon soft earth bounce
    if (elev < 0.0) {
      float groundT = smoothstep(0.0, -0.26, elev);
      skyCol = mix(uHorizonColor, uGroundBounceColor, groundT);
    }

    // 2. Solar Rayleigh/Mie scattering halo & western horizon sunset blush
    float sunCos = dot(dir, uSunDir);
    float sunClamped = max(sunCos, 0.0);

    // Directional horizon warmth concentrated around sun azimuth
    vec2 dirXZ = normalize(dir.xz + vec2(1e-5));
    vec2 sunXZ = normalize(uSunDir.xz + vec2(1e-5));
    float azAlign = max(dot(dirXZ, sunXZ), 0.0);
    float lowHorizonBand = exp(-max(elev, 0.0) * 7.5) * smoothstep(-0.08, 0.02, elev);

    float sunsetBlushStrength = (1.0 - uNightFactor * 0.88) * (0.28 + 0.72 * pow(azAlign, 2.2));
    skyCol += uSunGlowColor * lowHorizonBand * sunsetBlushStrength * 0.42;

    // Wide Mie forward scattering + tight golden corona
    float wideHalo = pow(sunClamped, 6.0) * 0.24 * (1.0 - uNightFactor * 0.85);
    float midCorona = pow(sunClamped, 48.0) * 0.55 * (1.0 - uNightFactor * 0.92);
    float tightCorona = pow(sunClamped, 360.0) * 1.15 * uSunDiscVisibility;
    skyCol += uSunGlowColor * (wideHalo + midCorona + tightCorona);

    // Crisp limb-darkened solar disc
    float sunDisc = smoothstep(0.99932, 0.99968, sunCos) * uSunDiscVisibility;
    skyCol += mix(uSunGlowColor, vec3(1.0, 0.99, 0.95), 0.75) * sunDisc * 3.2;

    // 3. Soft silvery moon disc & lunar atmospheric halo
    if (uMoonVisibility > 0.01) {
      float moonCos = dot(dir, uMoonDir);
      float moonClamped = max(moonCos, 0.0);
      float moonHalo = (pow(moonClamped, 18.0) * 0.14 + pow(moonClamped, 160.0) * 0.32) * uMoonVisibility;
      float moonDisc = smoothstep(0.99945, 0.99966, moonCos) * uMoonVisibility;
      // Subtle crater variation across the moon disc
      float maria = 0.88 + 0.12 * sin(dir.x * 290.0 + dir.y * 210.0) * cos(dir.z * 260.0);
      vec3 moonColor = vec3(0.86, 0.92, 1.0);
      skyCol += moonColor * moonHalo + moonColor * moonDisc * 1.85 * maria;
    }

    // 4. Crisp twinkling procedural starfield + subtle night sky airglow band
    if (uStarVisibility > 0.01 && elev > 0.01) {
      float horizonFade = smoothstep(0.02, 0.26, elev);
      vec3 stars = vec3(0.0);
      stars += starLayer(dir, 52.0, 0.935, 0.11, uTime) * 1.15;
      stars += starLayer(dir, 128.0, 0.945, 0.13, uTime * 0.8 + 11.4) * 0.65;

      // Very delicate diagonal Milky Way dust ribbon across the upper night sky
      float galacticPlane = 1.0 - abs(dot(dir, normalize(vec3(0.58, 0.42, -0.69))));
      float mwBand = pow(max(galacticPlane, 0.0), 7.0) * horizonFade;
      float mwTexture = 0.6 + 0.4 * sin(dir.x * 9.0 + dir.z * 7.0) * cos(dir.y * 11.0);
      vec3 milkyWay = vec3(0.10, 0.15, 0.28) * mwBand * mwTexture * 0.55;

      skyCol += (stars * horizonFade + milkyWay) * uStarVisibility;
    }

    // 5. Santa Cruz Mountains (West/Southwest) & distant Diablo Range (East) silhouette
    float az = atan(dir.x, -dir.z); // 0 = North, -PI/2 = West, +PI/2 = East, +-PI = South

    // Weight profile: high Santa Cruz Mountains in W/SW (-X, +Z), lower foothills East (+X), open Bay North (-Z)
    float westWeight = smoothstep(-0.2, 0.85, -dir.x * 0.82 + dir.z * 0.56);
    float eastWeight = smoothstep(0.15, 0.9, dir.x * 0.88 + dir.z * 0.35);
    float bayOpenDip = 1.0 - 0.72 * smoothstep(0.35, 0.95, -dir.z);

    float farHeight = (0.008 + westWeight * 0.048 + eastWeight * 0.024) * bayOpenDip;
    farHeight *= 0.62 + 0.65 * ridgeWave(az + 0.45);

    float nearHeight = (0.004 + westWeight * 0.030 + eastWeight * 0.015) * bayOpenDip;
    nearHeight *= 0.58 + 0.62 * ridgeWave(az * 1.35 + 2.1);

    // Subtle aerial perspective blending distant mountains smoothly into horizon haze
    vec3 farMtnCol = mix(uMountainFarColor, uHorizonColor, 0.42);
    vec3 nearMtnCol = mix(uMountainNearColor, uHorizonColor, 0.22);
    // Warm sunlit rim along ridge crest when sun is low behind the Santa Cruz Mountains
    float ridgeRim = smoothstep(farHeight - 0.006, farHeight, elev) * pow(azAlign, 4.0) * (1.0 - uNightFactor * 0.75);
    farMtnCol += uSunGlowColor * ridgeRim * 0.28;

    float farMask = smoothstep(farHeight + 0.0025, farHeight - 0.0018, elev);
    float nearMask = smoothstep(nearHeight + 0.0020, nearHeight - 0.0015, elev);

    // Ground mask blends smoothly below y = 0 so horizon matches scene fog cleanly
    float belowZeroMask = smoothstep(0.002, -0.015, elev);
    skyCol = mix(skyCol, farMtnCol, farMask * (1.0 - belowZeroMask));
    skyCol = mix(skyCol, nearMtnCol, nearMask * (1.0 - belowZeroMask));

    // Gentle horizon mist seam softening right at y = 0
    float horizonMist = exp(-abs(elev) * 24.0) * 0.28;
    skyCol = mix(skyCol, mix(uHorizonColor, uGroundBounceColor, 0.30), horizonMist * (1.0 - horizonBlend * 0.2));

    gl_FragColor = vec4(skyCol, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface SkyDomeHandle {
  mesh: THREE.Mesh;
  uniforms: {
    uZenithColor: { value: THREE.Color };
    uMidSkyColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunGlowColor: { value: THREE.Color };
    uGroundBounceColor: { value: THREE.Color };
    uMountainNearColor: { value: THREE.Color };
    uMountainFarColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uMoonDir: { value: THREE.Vector3 };
    uTime: { value: number };
    uStarVisibility: { value: number };
    uMoonVisibility: { value: number };
    uSunDiscVisibility: { value: number };
    uNightFactor: { value: number };
  };
  followCamera(cameraPos: THREE.Vector3): void;
  dispose(): void;
}

/**
 * Builds the procedural atmospheric sky dome with Rayleigh/Mie gradients,
 * limb-darkened sun/moon, Santa Cruz Mountains silhouette, and twinkling starfield.
 * Radius 310m fits comfortably inside the camera's 420m far plane at all positions.
 */
export function createSkyDome(): SkyDomeHandle {
  const uniforms = {
    uZenithColor: { value: new THREE.Color('#2566b5') },
    uMidSkyColor: { value: new THREE.Color('#68a7de') },
    uHorizonColor: { value: new THREE.Color('#e5ebf2') },
    uSunGlowColor: { value: new THREE.Color('#fff4d6') },
    uGroundBounceColor: { value: new THREE.Color('#d8cbb8') },
    uMountainNearColor: { value: new THREE.Color('#5e758d') },
    uMountainFarColor: { value: new THREE.Color('#8ca3ba') },
    uSunDir: { value: new THREE.Vector3(-0.4, 0.72, 0.56).normalize() },
    uMoonDir: { value: new THREE.Vector3(0.55, 0.62, 0.56).normalize() },
    uTime: { value: 0 },
    uStarVisibility: { value: 0 },
    uMoonVisibility: { value: 0 },
    uSunDiscVisibility: { value: 1 },
    uNightFactor: { value: 0 },
  };

  const geometry = new THREE.SphereGeometry(310, 48, 32);
  const material = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
    toneMapped: true,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'mountain-view-sky-dome';
  mesh.renderOrder = -100;
  mesh.frustumCulled = false;

  return {
    mesh,
    uniforms,
    followCamera(cameraPos: THREE.Vector3) {
      mesh.position.set(cameraPos.x, 0, cameraPos.z);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
