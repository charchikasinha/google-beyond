import * as THREE from 'three';
import type { GraphicsQuality } from '../../types/world';

const CLOUD_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aClusterOrigin;
  attribute float aClusterSpeed;
  attribute vec3 aPuffScale;
  attribute float aPuffSeed;

  uniform float uTime;
  uniform vec2 uCameraXZ;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vSeed;
  varying float vEdgeFade;

  void main() {
    // Transform puff vertex inside its cloud cluster
    vec3 localOffset = (instanceMatrix * vec4(position, 1.0)).xyz;

    // Seamless infinite world-space Bay breeze drift wrapped around the camera
    float span = 430.0;
    vec2 rawXZ = aClusterOrigin.xz + vec2(uTime * aClusterSpeed, uTime * aClusterSpeed * 0.22);
    vec2 relXZ = mod(rawXZ - uCameraXZ + span * 0.5, span) - span * 0.5;

    vec3 clusterWorldCenter = vec3(uCameraXZ.x + relXZ.x, aClusterOrigin.y, uCameraXZ.y + relXZ.y);
    vec3 worldPos = clusterWorldCenter + localOffset;

    // Exact ellipsoid normal (inverse-scale in puff space, then rotated by upper-left rotation)
    mat3 rotScale = mat3(instanceMatrix);
    vec3 invScale = 1.0 / max(aPuffScale, vec3(0.05));
    // Extract pure rotation columns by dividing each column by its length
    vec3 col0 = rotScale[0] * invScale.x;
    vec3 col1 = rotScale[1] * invScale.y;
    vec3 col2 = rotScale[2] * invScale.z;
    mat3 pureRot = mat3(col0, col1, col2);
    vec3 ellipsoidNormal = normalize(pureRot * (normal * invScale));

    vWorldPos = worldPos;
    vWorldNormal = ellipsoidNormal;
    vSeed = aPuffSeed;

    float horizDist = length(relXZ);
    vEdgeFade = smoothstep(210.0, 138.0, horizDist);

    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  }
`;

const CLOUD_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec3 uLitColor;
  uniform vec3 uShadowColor;
  uniform vec3 uRimColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform float uOpacity;
  uniform float uTime;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vSeed;
  varying float vEdgeFade;

  float softBillow(vec3 p) {
    float n = sin(p.x * 0.14 + vSeed * 6.2) * cos(p.z * 0.13 - vSeed * 4.1);
    n += 0.5 * sin(p.y * 0.32 + p.x * 0.21 + uTime * 0.04);
    n += 0.25 * cos(p.z * 0.29 - p.y * 0.19);
    return n * 0.5 + 0.5;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);

    // View-dependent soft edge feathering so puffs dissolve like vapor
    float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float billow = softBillow(vWorldPos);
    float softAlpha = smoothstep(0.12, 0.88, pow(ndotv, 1.15) * (0.78 + 0.35 * billow));
    float alpha = softAlpha * uOpacity * vEdgeFade;

    if (alpha < 0.015) discard;

    // Directional top-lit & sun-facing shading
    float sunWrap = dot(N, uSunDir) * 0.5 + 0.5;
    float skyTop = N.y * 0.5 + 0.5;
    float litFactor = clamp(sunWrap * 0.65 + skyTop * 0.35 + (billow - 0.5) * 0.16, 0.0, 1.0);

    vec3 col = mix(uShadowColor, uLitColor, smoothstep(0.18, 0.88, litFactor));

    // Silver/golden forward-scattering rim glow when near sun direction
    vec3 viewRay = normalize(vWorldPos - cameraPosition);
    float forwardScatter = pow(max(dot(viewRay, uSunDir), 0.0), 6.0);
    float rimEdge = pow(1.0 - ndotv, 1.8);
    col += uRimColor * (forwardScatter * (0.35 + 0.55 * rimEdge) + rimEdge * max(dot(N, uSunDir), 0.0) * 0.18);

    // Subtle aerial perspective toward sky horizon at far edges
    col = mix(uHorizonColor, col, 0.35 + 0.65 * vEdgeFade);

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface CloudsHandle {
  mesh: THREE.InstancedMesh;
  uniforms: {
    uLitColor: { value: THREE.Color };
    uShadowColor: { value: THREE.Color };
    uRimColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uOpacity: { value: number };
    uTime: { value: number };
    uCameraXZ: { value: THREE.Vector2 };
  };
  setQuality(quality: GraphicsQuality): void;
  dispose(): void;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Creates drifting high-altitude California cumulus/cirrus cloud clusters using
 * a single zero-CPU-overhead GPU-drifted InstancedMesh.
 */
export function createCaliforniaClouds(): CloudsHandle {
  const rng = mulberry32(2000094043);

  const clusterCount = 28;
  const puffsPerCluster = 6;
  const maxInstances = clusterCount * puffsPerCluster;

  const baseGeo = new THREE.IcosahedronGeometry(1, 2);
  const origins = new Float32Array(maxInstances * 3);
  const speeds = new Float32Array(maxInstances);
  const scales = new Float32Array(maxInstances * 3);
  const seeds = new Float32Array(maxInstances);

  const uniforms = {
    uLitColor: { value: new THREE.Color('#ffffff') },
    uShadowColor: { value: new THREE.Color('#bfd0e2') },
    uRimColor: { value: new THREE.Color('#fff3d6') },
    uHorizonColor: { value: new THREE.Color('#d8e4ef') },
    uSunDir: { value: new THREE.Vector3(-0.4, 0.72, 0.56).normalize() },
    uOpacity: { value: 0.78 },
    uTime: { value: 0 },
    uCameraXZ: { value: new THREE.Vector2(0, 0) },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: CLOUD_VERTEX_SHADER,
    fragmentShader: CLOUD_FRAGMENT_SHADER,
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    fog: false,
    toneMapped: true,
  });

  const mesh = new THREE.InstancedMesh(baseGeo, material, maxInstances);
  mesh.name = 'california-clouds';
  mesh.frustumCulled = false;
  mesh.renderOrder = -60;

  const dummy = new THREE.Object3D();
  let idx = 0;

  for (let c = 0; c < clusterCount; c++) {
    // Spread evenly around the sky dome with stratified golden-angle distribution
    const angle = c * 2.3999632 + (rng() - 0.5) * 0.35;
    const radius = 38 + Math.sqrt((c + 0.5) / clusterCount) * 165;
    const cx = Math.cos(angle) * radius;
    const cz = Math.sin(angle) * radius;
    const cy = 66 + rng() * 34; // High above Gradient Canopy's 26.5m roof peak
    const speed = 1.15 + rng() * 1.45;
    const clusterScale = 0.78 + rng() * 0.75;
    const clusterYaw = rng() * Math.PI * 2;

    for (let p = 0; p < puffsPerCluster; p++) {
      // Arrange puffs into soft elongated California coastal fair-weather clouds
      const frac = p / (puffsPerCluster - 1) - 0.5;
      const along = frac * 22 * clusterScale + (rng() - 0.5) * 4.5;
      const across = (rng() - 0.5) * 8.5 * clusterScale;
      const lift = (1.0 - Math.abs(frac) * 1.55) * 3.4 * clusterScale + (rng() - 0.5) * 1.5;

      const cosY = Math.cos(clusterYaw);
      const sinY = Math.sin(clusterYaw);
      const px = along * cosY - across * sinY;
      const pz = along * sinY + across * cosY;

      const sx = (8.5 + (1.0 - Math.abs(frac)) * 5.2 + rng() * 3.2) * clusterScale;
      const sy = (2.6 + (1.0 - Math.abs(frac)) * 2.2 + rng() * 1.1) * clusterScale;
      const sz = (6.8 + (1.0 - Math.abs(frac)) * 3.5 + rng() * 2.8) * clusterScale;

      dummy.position.set(px, lift, pz);
      dummy.rotation.set(0, clusterYaw + (rng() - 0.5) * 0.5, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);

      origins[idx * 3] = cx;
      origins[idx * 3 + 1] = cy;
      origins[idx * 3 + 2] = cz;
      speeds[idx] = speed;
      scales[idx * 3] = sx;
      scales[idx * 3 + 1] = sy;
      scales[idx * 3 + 2] = sz;
      seeds[idx] = rng();
      idx++;
    }
  }

  mesh.instanceMatrix.needsUpdate = true;
  baseGeo.setAttribute('aClusterOrigin', new THREE.InstancedBufferAttribute(origins, 3));
  baseGeo.setAttribute('aClusterSpeed', new THREE.InstancedBufferAttribute(speeds, 1));
  baseGeo.setAttribute('aPuffScale', new THREE.InstancedBufferAttribute(scales, 3));
  baseGeo.setAttribute('aPuffSeed', new THREE.InstancedBufferAttribute(seeds, 1));

  return {
    mesh,
    uniforms,
    setQuality(quality: GraphicsQuality) {
      if (quality === 'low') {
        mesh.count = Math.floor(maxInstances * 0.35);
      } else if (quality === 'medium') {
        mesh.count = Math.floor(maxInstances * 0.68);
      } else {
        mesh.count = maxInstances;
      }
    },
    dispose() {
      baseGeo.dispose();
      material.dispose();
    },
  };
}
