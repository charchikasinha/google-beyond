import * as THREE from 'three';
import type {
  GraphicsQuality,
  SceneModuleContext,
  SceneModuleResult,
  TimeOfDay,
  WorldFrameState,
} from '../../types/world';
import { PlazaTextureFactory } from './textures';
import { buildHardscape } from './hardscape';
import { buildArtworks } from './artworks';
import { buildLandscape } from './landscape';
import { buildEasterEggs } from './easterEggs';
import { buildSurroundings } from './surroundings';

/**
 * Outdoor Plaza, 6 Real Public Art Installations, Native California Gardens,
 * Bikeways, Sculpted Seating, and 10 Hidden Collectible Easter Eggs for
 * Google Visitor Experience at Gradient Canopy (Mountain View, CA).
 */
export function buildPlazaModule(ctx: SceneModuleContext): SceneModuleResult {
  const group = new THREE.Group();
  group.name = 'plaza-module';

  const texFactory = new PlazaTextureFactory();

  const hardscape = buildHardscape(ctx, texFactory);
  const artworks = buildArtworks(ctx, texFactory);
  const landscape = buildLandscape(ctx, texFactory);
  const easterEggs = buildEasterEggs();
  const surroundings = buildSurroundings(ctx, texFactory);

  group.add(
    hardscape.group,
    artworks.group,
    landscape.group,
    easterEggs.group,
    surroundings.group,
  );

  const colliders = [
    ...hardscape.colliders,
    ...artworks.colliders,
    ...landscape.colliders,
    ...surroundings.colliders,
  ];
  const interactables = [
    ...hardscape.interactables,
    ...artworks.interactables,
    ...easterEggs.interactables,
    ...surroundings.interactables,
  ];
  const seats = [...hardscape.seats];

  let activeTime: TimeOfDay = ctx.getTimeOfDay();

  const update = (dt: number, elapsed: number, state: WorldFrameState) => {
    activeTime = state.timeOfDay;
    hardscape.update(dt, elapsed, activeTime);
    artworks.update(dt, elapsed, activeTime);
    landscape.update(dt, elapsed);
    easterEggs.update(dt, elapsed);
    surroundings.update(dt, elapsed, activeTime);
  };

  const onTimeOfDayChange = (time: TimeOfDay) => {
    activeTime = time;
  };

  const onGraphicsQualityChange = (quality: GraphicsQuality) => {
    hardscape.setGraphicsQuality(quality);
    artworks.setGraphicsQuality(quality);
    landscape.setGraphicsQuality(quality);
    surroundings.setGraphicsQuality(quality);
  };

  const dispose = () => {
    hardscape.dispose();
    artworks.dispose();
    landscape.dispose();
    easterEggs.dispose();
    surroundings.dispose();
    texFactory.dispose();
    group.clear();
  };

  return {
    name: 'plaza',
    group,
    colliders,
    interactables,
    seats,
    update,
    onTimeOfDayChange,
    onGraphicsQualityChange,
    dispose,
  };
}
