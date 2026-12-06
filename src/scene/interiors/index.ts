import * as THREE from 'three';
import type {
  Collider,
  GraphicsQuality,
  Interactable,
  SceneModuleContext,
  SceneModuleResult,
  SeatSpot,
  TimeOfDay,
  WorldFrameState,
} from '../../types/world';
import { buildCafeAndPatio } from './cafeAndPatio';
import { buildConcourseAndDiscovery } from './concourse';
import { buildGoogleStore } from './googleStore';
import { buildTheHuddle } from './huddle';
import { buildPopupShop } from './popupShop';
import {
  DisposableRegistry,
  buildFlooringCeilingsAndLighting,
  createSharedInteriorMaterials,
  getInteriorLightWarmth,
  optimizeInteriorDrawCalls,
  type InteriorBuildContext,
  type InteriorUpdatable,
  type ManagedEmissive,
  type ManagedInteriorLight,
} from './shared';

/**
 * Full walkable Interiors Module for Google Visitor Experience at Gradient Canopy:
 * - Architectural terrazzo & warm oak/birch flooring, suspended acoustic timber ceiling baffles & lighting
 * - Google Store Mountain View (Aidlin Darling sinuous oak Cabinet of Curiosities, Pixel/Watch/Buds/Nest/Merch, Maka Oniye art)
 * - Pop-Up Shop (Bay Area makers MOMENT/SJMADE & The Village Market pegboards, ceramics, botanicals, textiles)
 * - Café @ Mountain View (fluted oak & terrazzo espresso bar, pastry case, Farm to Table Roundtrip mural, indoor seating)
 *   + Shaded Outdoor Teak Patio furniture & architectural canvas umbrellas
 * - The Huddle (Douglas fir acoustic walls, live dynamic CanvasTexture LED presentation wall, podium & tiered seating)
 * - Gradient Canvas Concourse (backlit digital art panels, Visitor Welcome Desk & 5 Virtual Google Discovery Pods)
 */
export function buildInteriorsModule(ctx: SceneModuleContext): SceneModuleResult {
  const root = new THREE.Group();
  root.name = 'interiors-module';

  const registry = new DisposableRegistry();
  const materials = createSharedInteriorMaterials(ctx.textures, registry);
  const colliders: Collider[] = [];
  const interactables: Interactable[] = [];
  const seats: SeatSpot[] = [];
  const lights: ManagedInteriorLight[] = [];
  const emissives: ManagedEmissive[] = [];
  const updatables: InteriorUpdatable[] = [];

  const buildCtx: InteriorBuildContext = {
    root,
    textures: ctx.textures,
    registry,
    materials,
    colliders,
    interactables,
    seats,
    lights,
    emissives,
    updatables,
  };

  // 1. Flooring, acoustic timber ceilings, track lighting & warm architectural light grid
  buildFlooringCeilingsAndLighting(buildCtx);

  // 2. All four walkable interior venues + shaded outdoor teak patio + concourse discovery pods
  buildGoogleStore(buildCtx);
  buildPopupShop(buildCtx);
  buildCafeAndPatio(buildCtx);
  const cleanupHuddle = buildTheHuddle(buildCtx);
  buildConcourseAndDiscovery(buildCtx);

  // 3. Batch static meshes by material while strictly preserving Interactable & animated boundaries
  optimizeInteriorDrawCalls(buildCtx);

  // Smoothly interpolated interior dusk/night lighting warmth state
  let targetWarmth = getInteriorLightWarmth(ctx.getTimeOfDay());
  let currentWarmth = targetWarmth;
  let qualityScale = ctx.getGraphicsQuality() === 'low' ? 0.72 : 1.0;

  const applyLightingWarmth = (w: number): void => {
    for (let i = 0; i < lights.length; i++) {
      const item = lights[i];
      item.light.intensity =
        (item.baseIntensity + (item.nightIntensity - item.baseIntensity) * w) * qualityScale;
    }
    for (let i = 0; i < emissives.length; i++) {
      const em = emissives[i];
      em.material.emissiveIntensity =
        em.dayIntensity + (em.nightIntensity - em.dayIntensity) * w;
    }
  };

  applyLightingWarmth(currentWarmth);

  const onTimeOfDayChange = (time: TimeOfDay): void => {
    targetWarmth = getInteriorLightWarmth(time);
  };

  const onGraphicsQualityChange = (quality: GraphicsQuality): void => {
    qualityScale = quality === 'low' ? 0.72 : quality === 'medium' ? 0.9 : 1.0;
    // On low quality, disable every second accent point light to trim fragment cost
    for (let i = 0; i < lights.length; i++) {
      lights[i].light.visible = quality !== 'low' || i % 2 === 0;
    }
    applyLightingWarmth(currentWarmth);
  };

  const update = (dt: number, elapsed: number, state: WorldFrameState): void => {
    targetWarmth = getInteriorLightWarmth(state.timeOfDay);
    const lerpRate = Math.min(1, dt * 3.2);
    if (Math.abs(targetWarmth - currentWarmth) > 0.001) {
      currentWarmth += (targetWarmth - currentWarmth) * lerpRate;
      applyLightingWarmth(currentWarmth);
    }

    for (let i = 0; i < updatables.length; i++) {
      updatables[i](dt, elapsed, state, currentWarmth);
    }
  };

  const dispose = (): void => {
    cleanupHuddle();
    registry.dispose();
    root.clear();
  };

  return {
    name: 'interiors',
    group: root,
    colliders,
    interactables,
    seats,
    update,
    onTimeOfDayChange,
    onGraphicsQualityChange,
    dispose,
  };
}
