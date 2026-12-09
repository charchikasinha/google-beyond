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
import { buildOfficeLobby } from './officeLobby';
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
 * Full walkable Interiors Module for Google Visitor Experience at Gradient Canopy (v5):
 * - Architectural terrazzo & warm oak/birch flooring, bespoke per-venue ceilings & lighting
 * - Gradient Canopy Office Reception Lobby (visible through protruding cedar glass entrance: terrazzo, curved pale-oak reception desk, optical turnstiles, backlit Google logo)
 * - Google Store Mountain View (X:[-36,-8]: round walk-in wooden cubby drum, checkout island, illuminated L-shelves, Big G Lounge, Pixel/Watch/Buds/Nest, Maka Oniye art)
 * - Café @ Mountain View (X:[-8,+20]: sweeping marble & forest-green tile counter, Farm to Table mural, curved blonde-oak arch, 3-mirror partition, golden alcove, coffered oak ceiling)
 *   + Expanded Elevated Dark-Wood Café Deck (X:[-8,+22], Z:[4,15.6]) with 9 square market umbrellas & built-in walnut benches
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

  // 2. All four ground-floor zones + expanded dark-wood Café Deck + rear concourse discovery pods
  buildOfficeLobby(buildCtx);
  buildGoogleStore(buildCtx);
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
    qualityScale = quality === 'low' ? 0.78 : quality === 'medium' ? 0.92 : 1.0;
    // Keep light visibility constant so Three.js never triggers a full PBR shader recompile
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
