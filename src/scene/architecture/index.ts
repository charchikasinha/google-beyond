import * as THREE from 'three';
import type {
  SceneModuleContext,
  SceneModuleResult,
  TimeOfDay,
} from '../../types/world';
import { buildDragonscaleCanopy } from './dragonscaleCanopy';
import { buildNorthOfficeWing } from './northOfficeWing';
import { buildCurtainWallsAndSignage } from './curtainWalls';
import { buildGooglePinwheels } from './pinwheels';
import { buildArchitecturalDiscoveryHotspots } from './discoveryHotspots';

/**
 * Gradient Canopy Architecture Module — v5 Photo-Accurate Edition (BIG + Heatherwick Studio)
 * Google Visitor Experience — 2000 N. Shoreline Blvd, Mountain View, CA
 *
 * Composes:
 * 1. Sweeping doubly-curved "dragonscale" BIPV solar canopy roof (~2,200 instanced 3D
 *    metallic silver shingles + 37 sculpted crescent "smile" clerestory skylights on top,
 *    bright off-white corrugated acoustic canopy decking + exposed WHITE 3D structural steel
 *    space-frame truss grid underneath, curved brushed-silver metallic fascia, and dramatic
 *    angled V-shaped WHITE structural steel perimeter columns anchored cleanly to terrace/ground).
 * 2. Soaring 2-story continuous blue-tinted architectural glass office curtain wall directly
 *    above Office Entrance, Google Store, Café & The Huddle (y = 7.20m cleanly up to the curved
 *    canopy soffit), seamlessly integrated with the rear stepped North Office Wing.
 * 3. Protruding warm vertical-cedar clad Glass Office Entrance Pavilion (X:[-48,-36], Z:[4.0,6.6])
 *    with slatted cedar side returns, closed stainless double doors, badge bollard, corner photo
 *    props & clickable lobby interactable; shifted soaring Google Store facade (X:[-36,-8]) with
 *    unbroken `Google Pixel 10` wall & floral decals; expanded Café (X:[-8,20]) & The Huddle
 *    (X:[20,42]) cedar headers, direct-on-glass white Google Sans typography, & Café↔Huddle portal.
 * 4. 3 giant spinning Google-colored kinetic pinwheel sculptures mounted along the elevated
 *    terrace in front of Google Store (`PINWHEEL_ANCHORS`: -26.5, -22.0, -17.5).
 * 5. 8 clickable Architectural & Sustainability Discovery beacons calibrated to v5 elevations.
 */
export function buildArchitectureModule(ctx: SceneModuleContext): SceneModuleResult {
  const group = new THREE.Group();
  group.name = 'gradient-canopy-architecture';

  const canopy = buildDragonscaleCanopy(ctx);
  const officeWing = buildNorthOfficeWing(ctx);
  const curtainWalls = buildCurtainWallsAndSignage(ctx);
  const pinwheels = buildGooglePinwheels(ctx);
  const discovery = buildArchitecturalDiscoveryHotspots(ctx);

  group.add(
    canopy.group,
    officeWing.group,
    curtainWalls.group,
    pinwheels.group,
    discovery.group,
  );

  let activeTime: TimeOfDay = ctx.getTimeOfDay();

  return {
    name: 'architecture',
    group,
    colliders: canopy.colliders,
    interactables: [
      ...curtainWalls.interactables,
      ...pinwheels.interactables,
      ...discovery.interactables,
    ],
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
      pinwheels.update(dt, elapsed, activeTime);
      discovery.update(dt, elapsed, state.discoveryMode);
    },
    dispose: () => {
      canopy.dispose();
      officeWing.dispose();
      curtainWalls.dispose();
      pinwheels.dispose();
      discovery.dispose();
      group.clear();
    },
  };
}
