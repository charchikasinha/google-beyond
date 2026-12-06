import * as THREE from 'three';
import type {
  SceneModuleContext,
  SceneModuleResult,
  TimeOfDay,
} from '../../types/world';
import { buildDragonscaleCanopy } from './dragonscaleCanopy';
import { buildNorthOfficeWing } from './northOfficeWing';
import { buildCurtainWallsAndSignage } from './curtainWalls';
import { buildArchitecturalDiscoveryHotspots } from './discoveryHotspots';

/**
 * Gradient Canopy Architecture Module (BIG + Heatherwick Studio)
 * Google Visitor Experience — 2000 N. Shoreline Blvd, Mountain View, CA
 *
 * Composes:
 * 1. Sweeping doubly-curved "dragonscale" BIPV solar canopy roof (~2,200 instanced 3D
 *    metallic silver shingles, warm FSC mass-timber soffit, curved steel diagrid ribs,
 *    36 sculpted crescent "smile" clerestory skylights, tapered steel masts & spider capitals).
 * 2. Stepped two-story glazed & mass-timber North Office Wing + public green-roof decks.
 * 3. Ground-floor bird-safe low-iron glass curtain walls, wide-open sliding doorway portals
 *    aligned 1:1 to `WALL_SPECS` / `splitWallSegments()`, and minimalist architectural signage.
 * 4. 8 clickable Architectural & Sustainability Discovery beacons toggled by `discoveryMode`.
 * 5. Smooth dynamic day/night architectural lighting response across all 5 `TimeOfDay` modes.
 */
export function buildArchitectureModule(ctx: SceneModuleContext): SceneModuleResult {
  const group = new THREE.Group();
  group.name = 'gradient-canopy-architecture';

  const canopy = buildDragonscaleCanopy(ctx);
  const officeWing = buildNorthOfficeWing(ctx);
  const curtainWalls = buildCurtainWallsAndSignage(ctx);
  const discovery = buildArchitecturalDiscoveryHotspots(ctx);

  group.add(canopy.group, officeWing.group, curtainWalls.group, discovery.group);

  let activeTime: TimeOfDay = ctx.getTimeOfDay();

  return {
    name: 'architecture',
    group,
    colliders: canopy.colliders,
    interactables: discovery.interactables,
    hotspots: discovery.hotspots,
    onTimeOfDayChange: (time: TimeOfDay) => {
      activeTime = time;
    },
    onDiscoveryModeChange: (enabled: boolean) => {
      discovery.setDiscoveryMode(enabled);
    },
    update: (dt, elapsed, state) => {
      activeTime = state.timeOfDay;
      canopy.updateLighting(activeTime, dt, elapsed);
      officeWing.updateLighting(activeTime, dt);
      curtainWalls.updateLighting(activeTime, dt);
      discovery.update(dt, elapsed, state.discoveryMode);
    },
    dispose: () => {
      canopy.dispose();
      officeWing.dispose();
      curtainWalls.dispose();
      discovery.dispose();
      group.clear();
    },
  };
}
