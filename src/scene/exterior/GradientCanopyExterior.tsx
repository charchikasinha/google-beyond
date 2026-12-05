import React, { useEffect } from 'react';
import { registerColliders, unregisterColliders } from '../../systems/collision';
import { DragonscaleCanopyRoof } from './DragonscaleCanopyRoof';
import { GlassFacadeAndSignage } from './GlassFacadeAndSignage';
import { JoaquinRoadAndPodium } from './JoaquinRoadAndPodium';
import { PlazaAndGBikes } from './PlazaAndGBikes';
import { NativeGardensAndTrees } from './NativeGardensAndTrees';
import { DiscoveryAndEasterEggs } from './DiscoveryAndEasterEggs';
import { CampusContextAndWayfinding } from './CampusContextAndWayfinding';
import { EXTERIOR_COLLIDERS, EXTERIOR_COLLIDER_IDS } from './exteriorColliders';

/**
 * v2 Real-World Gradient Canopy Exterior & Campus Landscaping:
 * - Joaquin Road with Class II green bike lanes, sidewalks, ADA drop-off bay,
 *   and 3 flush raised zebra crosswalks
 * - Elevated architectural podium (Y = 1.8 m), 3 grand 12-step staircases
 *   (with clickable central oak amphitheater seating), 2 flanking ADA ramps,
 *   and native-planted concrete retaining walls
 * - Elevated dragonscale solar canopy roof, smile-shaped clerestory skylights,
 *   FSC blond oak soffits, and 4 separate glazed storefronts (Google Store,
 *   Pop-Up Shop, The Huddle, Café @ Mountain View)
 * - Outdoor Art Plaza across Joaquin Road with sculpted +0.80 m Halo knoll,
 *   clickable benches, GBike rack, instanced California oaks & wildflowers,
 *   5 architectural discovery hotspots, and 3 collectible Easter eggs
 */
export const GradientCanopyExterior: React.FC = () => {
  useEffect(() => {
    registerColliders(EXTERIOR_COLLIDERS);
    return () => {
      unregisterColliders(EXTERIOR_COLLIDER_IDS);
    };
  }, []);

  return (
    <group name="gradient-canopy-exterior">
      <JoaquinRoadAndPodium />
      <DragonscaleCanopyRoof />
      <GlassFacadeAndSignage />
      <PlazaAndGBikes />
      <NativeGardensAndTrees />
      <DiscoveryAndEasterEggs />
      <CampusContextAndWayfinding />
    </group>
  );
};

export default GradientCanopyExterior;
