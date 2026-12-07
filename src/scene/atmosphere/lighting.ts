import * as THREE from 'three';
import type { GraphicsQuality } from '../../types/world';

interface NightFillSpec {
  id: string;
  position: [number, number, number];
  color: string;
  maxIntensity: number;
  distance: number;
  decay: number;
  keepOnLow: boolean;
}

const NIGHT_FILL_SPECS: NightFillSpec[] = [
  {
    id: 'night-fill-plaza-orb',
    position: [2, 8.5, 28],
    color: '#ffd19c',
    maxIntensity: 24,
    distance: 62,
    decay: 1.45,
    keepOnLow: true,
  },
];

export interface NightFillEntry {
  light: THREE.PointLight;
  spec: NightFillSpec;
}

export interface LightingRigHandle {
  group: THREE.Group;
  keyLight: THREE.DirectionalLight;
  fillLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  nightFills: NightFillEntry[];
  setKeyDirection(dir: THREE.Vector3): void;
  setInteriorGlow(factor: number, elapsed: number): void;
  setQuality(quality: GraphicsQuality): void;
  dispose(): void;
}

/**
 * Physically responsive outdoor + nocturnal architectural lighting rig for
 * Gradient Canopy & the Google Visitor Experience.
 */
export function createLightingRig(): LightingRigHandle {
  const group = new THREE.Group();
  group.name = 'atmosphere-lighting-rig';

  // 1. Hemisphere sky/ground bounce
  const hemiLight = new THREE.HemisphereLight('#d2e7fc', '#c1b29d', 0.9);
  hemiLight.position.set(0, 80, 0);
  group.add(hemiLight);

  // 2. Primary shadow-casting DirectionalLight (Sun by day -> Silvery Moon at night)
  const keyLight = new THREE.DirectionalLight('#fff4df', 2.7);
  keyLight.castShadow = true;
  keyLight.target.position.set(0, 0, 6);
  keyLight.position.set(-45, 75, 58);

  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -76;
  keyLight.shadow.camera.right = 76;
  keyLight.shadow.camera.top = 72;
  keyLight.shadow.camera.bottom = -72;
  keyLight.shadow.camera.near = 12;
  keyLight.shadow.camera.far = 235;
  keyLight.shadow.bias = -0.00032;
  keyLight.shadow.normalBias = 0.036;
  keyLight.shadow.radius = 2.0;

  group.add(keyLight);
  group.add(keyLight.target);

  // 3. Soft architectural opposite-angle fill light (no shadow cost)
  const fillLight = new THREE.DirectionalLight('#bad6f4', 0.45);
  fillLight.position.set(55, 42, -48);
  fillLight.target.position.set(0, 4, 4);
  group.add(fillLight);
  group.add(fillLight.target);

  // 4. Warm architectural plaza nocturnal fill light (always visible so toggling time never recompiles shaders)
  const nightFills: NightFillEntry[] = NIGHT_FILL_SPECS.map((spec) => {
    const light = new THREE.PointLight(spec.color, 0, spec.distance, spec.decay);
    light.position.set(spec.position[0], spec.position[1], spec.position[2]);
    light.name = spec.id;
    light.visible = true;
    group.add(light);
    return { light, spec };
  });

  let currentQuality: GraphicsQuality = 'medium';
  let currentShadowSize = 1024;

  const setQuality = (quality: GraphicsQuality) => {
    currentQuality = quality;
    const enableShadow = quality !== 'low';
    keyLight.castShadow = enableShadow;

    const targetSize = quality === 'high' ? 2048 : 1024;
    if (enableShadow && targetSize !== currentShadowSize) {
      currentShadowSize = targetSize;
      keyLight.shadow.mapSize.set(targetSize, targetSize);
      if (keyLight.shadow.map) {
        keyLight.shadow.map.dispose();
        keyLight.shadow.map = null;
      }
      keyLight.shadow.needsUpdate = true;
    }
  };

  return {
    group,
    keyLight,
    fillLight,
    hemiLight,
    nightFills,
    setKeyDirection(dir: THREE.Vector3) {
      // Keep shadow-casting directional light above a gentle floor angle so shadows never streak
      const clampedY = Math.max(0.16, dir.y);
      const horizLen = Math.hypot(dir.x, dir.z);
      const normScale = horizLen > 0.0001 ? Math.sqrt(Math.max(0.01, 1 - clampedY * clampedY)) / horizLen : 0;
      const dx = dir.x * normScale;
      const dz = dir.z * normScale;

      keyLight.position.set(dx * 115, clampedY * 115, 6 + dz * 115);
      // Position subtle bounce fill roughly opposite the key light in XZ
      fillLight.position.set(-dx * 75, 38 + (1 - clampedY) * 18, 4 - dz * 75);
    },
    setInteriorGlow(factor: number, elapsed: number) {
      const active = factor > 0.01;
      for (let i = 0; i < nightFills.length; i++) {
        const entry = nightFills[i];
        const allowed = currentQuality !== 'low' || entry.spec.keepOnLow;
        if (!active || !allowed) {
          entry.light.intensity = 0;
        } else {
          const microShimmer = 0.985 + 0.015 * Math.sin(elapsed * 0.7 + i * 1.9);
          entry.light.intensity = entry.spec.maxIntensity * factor * microShimmer;
        }
      }
    },
    setQuality,
    dispose() {
      if (keyLight.shadow.map) {
        keyLight.shadow.map.dispose();
        keyLight.shadow.map = null;
      }
      group.clear();
    },
  };
}
