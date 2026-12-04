import React, { Suspense } from 'react';
import { GradientCanopyExterior } from './exterior/GradientCanopyExterior';
import { InteriorsGroup } from './interiors/InteriorsGroup';
import { PublicArtAndLife } from './art/PublicArtAndLife';
import { AtmosphereAndLighting } from './systems/AtmosphereAndLighting';
import { NavigationController } from './systems/NavigationController';

/**
 * Top-level 3D world composition for the Google Visitor Experience at Gradient Canopy.
 * Each child module is owned by a dedicated parallel builder with zero file overlap.
 */
export const World: React.FC = () => {
  return (
    <Suspense fallback={null}>
      <AtmosphereAndLighting />
      <NavigationController />
      <GradientCanopyExterior />
      <InteriorsGroup />
      <PublicArtAndLife />
    </Suspense>
  );
};

export default World;
