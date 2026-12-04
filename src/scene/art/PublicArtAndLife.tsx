import React from 'react';
import { Sculptures } from './Sculptures';
import { LivingWorld } from './LivingWorld';
import { SpatialAudioManager } from './SpatialAudioManager';

/**
 * Public Art, Living World, and Spatial Audio module for the
 * Google Visitor Experience at Gradient Canopy.
 *
 * Includes:
 * - 6 real outdoor Burning Man Project sculptures with clickable plaques & colliders
 * - Activity-scaled living crowds (walkers, photographers, store/café guests, Huddle workshop)
 * - 4 animated Google-colored GBikes cruising the Green Loop
 * - Circling native bird flock (roosted at night)
 * - Procedural Web Audio spatial ambient & footstep soundscape
 */
export const PublicArtAndLife: React.FC = () => {
  return (
    <group name="public-art-and-life">
      <Sculptures />
      <LivingWorld />
      <SpatialAudioManager />
    </group>
  );
};

export default PublicArtAndLife;
