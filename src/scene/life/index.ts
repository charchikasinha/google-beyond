import * as THREE from 'three';
import type {
  ActivityMode,
  GraphicsQuality,
  SceneModuleContext,
  SceneModuleResult,
  WorldFrameState,
} from '../../types/world';
import { createCrowdRig } from './crowdRig';
import { CAMPUS_NPC_SPECS } from './npcSchedules';
import { createGBikeFleet } from './gbikes';
import { createAmbientLife } from './ambientLife';

/**
 * Campus Life & Ambient Motion Module for the Google Visitor Experience at Gradient Canopy:
 * - 55 articulated stylized-realistic visitors & Google staff scaled by ActivityMode
 *   (quiet: 16, lively: 36, event: 55) with strolling loops through open portals,
 *   art photographers with flash glints, Store shoppers/staff, Café/Patio coffee sippers
 *   & glowing-laptop workers, and The Huddle presenter & audience
 * - 8 animated Google-colored GBikes with spinning spoked wheels & IK-pedaling cyclists
 *   cruising N. Shoreline Blvd and Charleston Rd bikeways in both directions
 * - 16 flocking California birds, 10 native Monarch butterflies & sunlit pollen motes
 *
 * Engineered for zero per-frame garbage allocations and silky 60fps performance.
 */
export function buildLifeModule(ctx: SceneModuleContext): SceneModuleResult {
  const group = new THREE.Group();
  group.name = 'life-module';

  const crowd = createCrowdRig(CAMPUS_NPC_SPECS);
  const gbikes = createGBikeFleet();
  const ambient = createAmbientLife();

  group.add(crowd.group, gbikes.group, ambient.group);

  let currentActivity: ActivityMode = ctx.getActivityMode();
  let currentQuality: GraphicsQuality = ctx.getGraphicsQuality();

  crowd.setActivityMode(currentActivity);
  gbikes.setActivityMode(currentActivity);
  ambient.setQuality(currentQuality);

  const onActivityModeChange = (mode: ActivityMode) => {
    if (mode !== currentActivity) {
      currentActivity = mode;
      crowd.setActivityMode(mode);
      gbikes.setActivityMode(mode);
    }
  };

  const onGraphicsQualityChange = (quality: GraphicsQuality) => {
    if (quality !== currentQuality) {
      currentQuality = quality;
      ambient.setQuality(quality);
    }
  };

  const update = (dt: number, elapsed: number, state: WorldFrameState) => {
    if (state.activityMode !== currentActivity) {
      onActivityModeChange(state.activityMode);
    }
    if (state.graphicsQuality !== currentQuality) {
      onGraphicsQualityChange(state.graphicsQuality);
    }

    crowd.update(dt, elapsed, state.timeOfDay);
    gbikes.update(dt, elapsed, state.timeOfDay);
    ambient.update(dt, elapsed, state.timeOfDay);
  };

  return {
    name: 'life',
    group,
    colliders: [],
    interactables: [],
    update,
    onActivityModeChange,
    onGraphicsQualityChange,
    dispose: () => {
      crowd.dispose();
      gbikes.dispose();
      ambient.dispose();
      group.clear();
    },
  };
}
