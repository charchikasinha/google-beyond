import React, { useEffect } from 'react';
import { registerColliders, unregisterColliders } from '../../systems/collision';
import { DragonscaleCanopyRoof } from './DragonscaleCanopyRoof';
import { GlassFacadeAndSignage } from './GlassFacadeAndSignage';
import { PlazaAndGBikes } from './PlazaAndGBikes';
import { NativeGardensAndTrees } from './NativeGardensAndTrees';
import { DiscoveryAndEasterEggs } from './DiscoveryAndEasterEggs';
import { EXTERIOR_COLLIDERS, EXTERIOR_COLLIDER_IDS } from './exteriorColliders';

/**
 * Gradient Canopy Exterior & Campus Landscaping
 *
 * Composes:
 * - Sweeping BIG + Heatherwick dragonscale solar canopy roof, smile-shaped
 *   clerestory skylights, warm FSC oak timber soffits, and cruciform steel columns
 * - Low-iron glass curtain-wall facades with wide-open walk-in entrance portals
 *   and crisp architectural monument & wayfinding signage
 * - Outdoor Plaza stone pavers, Café Patio hardscape, North Bayshore Green Loop,
 *   clickable tiered timber benches, lighting bollards, and Google GBike rack
 * - Sculpted California native oak woodlands, wind-swaying bunchgrasses, and
 *   pollinator wildflower beds (InstancedMesh for smooth 60fps performance)
 * - 5 architectural discovery hotspots + 3 hidden Google-colored Easter eggs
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
      <DragonscaleCanopyRoof />
      <GlassFacadeAndSignage />
      <PlazaAndGBikes />
      <NativeGardensAndTrees />
      <DiscoveryAndEasterEggs />
    </group>
  );
};

export default GradientCanopyExterior;
