import React, { useEffect, useMemo } from 'react';
import { PODIUM_ELEVATION } from '../../config/worldLayout';
import {
  createOakWoodMaterial,
  createTerrazzoMaterial,
} from '../../materials/materials';
import { registerColliders, unregisterColliders } from '../../systems/collision';
import { ColliderBox } from '../../types/world';
import { GoogleStoreZone } from './GoogleStoreZone';
import { CafeZone } from './CafeZone';
import { HuddleAndPopupZones } from './HuddleAndPopupZones';
import { MuralsDiscoveryAndEggs } from './MuralsDiscoveryAndEggs';

const P = PODIUM_ELEVATION;
const LOCAL_FLOOR_Y = 0.015;

/**
 * v2 Interior AABB colliders in WORLD coordinates (sitting at Y = PODIUM_ELEVATION = 1.8m).
 * Aligned strictly to the 4 side-by-side storefronts (Google Store, Pop-Up Shop, The Huddle,
 * Café @ Mountain View + Elevated Patio), leaving all 4 exterior doors at z = -4,
 * internal 5m passages (z = -14..-9), teleport points, and SEAT_POINTS completely clear.
 */
const INTERIOR_COLLIDERS: ColliderBox[] = [
  // Continuous north back wall & outer west/east enclosure walls
  { id: 'int-wall-north', min: [-38, P, -24.15], max: [38, P + 5.5, -23.7], tag: 'wall' },
  { id: 'int-wall-store-west', min: [-38.15, P, -24], max: [-37.7, P + 5.5, -4], tag: 'wall' },
  { id: 'int-wall-cafe-east-n', min: [37.7, P, -24], max: [38.15, P + 5.5, -10], tag: 'wall' },

  // Storefront partition dividers (leaving wide 5m internal doorways at z = -14..-9)
  { id: 'int-div-store-popup-n', min: [-14.15, P, -24], max: [-13.85, P + 5.2, -14], tag: 'wall' },
  { id: 'int-div-store-popup-s', min: [-14.15, P, -9], max: [-13.85, P + 5.2, -4.2], tag: 'wall' },
  { id: 'int-div-popup-huddle-n', min: [-2.15, P, -24], max: [-1.85, P + 5.2, -14], tag: 'wall' },
  { id: 'int-div-popup-huddle-s', min: [-2.15, P, -9], max: [-1.85, P + 5.2, -4.2], tag: 'wall' },
  { id: 'int-div-huddle-cafe-n', min: [13.85, P, -24], max: [14.15, P + 5.2, -14], tag: 'wall' },
  { id: 'int-div-huddle-cafe-s', min: [13.85, P, -9], max: [14.15, P + 5.2, -4.2], tag: 'wall' },

  // Google Store fixtures
  { id: 'int-store-spine', min: [-37.0, P, -22.5], max: [-34.2, P + 3.5, -5.5], tag: 'furniture' },
  { id: 'int-store-checkout', min: [-26.7, P, -22.9], max: [-20.3, P + 1.3, -21.5], tag: 'furniture' },
  { id: 'int-store-table-pixel', min: [-19.7, P, -10.2], max: [-17.3, P + 1.4, -8.8], tag: 'furniture' },
  { id: 'int-store-table-watch', min: [-19.7, P, -15.2], max: [-17.3, P + 1.4, -13.8], tag: 'furniture' },
  { id: 'int-store-table-buds', min: [-19.7, P, -20.2], max: [-17.3, P + 1.4, -18.8], tag: 'furniture' },
  { id: 'int-store-pedestal-nest', min: [-30.1, P, -19.6], max: [-28.9, P + 1.5, -18.4], tag: 'furniture' },
  { id: 'int-store-pedestal-hub', min: [-30.1, P, -14.1], max: [-28.9, P + 1.5, -12.9], tag: 'furniture' },
  { id: 'int-store-merch-rack', min: [-30.4, P, -8.6], max: [-28.6, P + 2.0, -7.4], tag: 'furniture' },

  // Pop-Up Shop fixtures
  { id: 'int-popup-island', min: [-9.8, P, -16.6], max: [-6.2, P + 1.4, -15.0], tag: 'furniture' },
  { id: 'int-popup-booth-w', min: [-13.6, P, -21.9], max: [-12.7, P + 2.8, -14.5], tag: 'furniture' },
  { id: 'int-popup-booth-e', min: [-3.3, P, -21.9], max: [-2.4, P + 2.8, -14.5], tag: 'furniture' },

  // The Huddle stage & community worktable
  { id: 'int-huddle-stage', min: [0.7, P, -23.3], max: [11.3, P + 0.8, -19.5], tag: 'furniture' },
  { id: 'int-huddle-worktable', min: [0.0, P, -7.45], max: [2.8, P + 1.1, -6.15], tag: 'furniture' },

  // Café @ Mountain View espresso bar, backsplash & grab-and-go cooler
  { id: 'int-cafe-counter', min: [32.1, P, -20.9], max: [33.5, P + 1.6, -10.1], tag: 'furniture' },
  { id: 'int-cafe-backsplash', min: [36.0, P, -21.2], max: [36.5, P + 4.4, -9.8], tag: 'wall' },
  { id: 'int-cafe-cooler', min: [33.6, P, -23.1], max: [36.0, P + 2.4, -22.1], tag: 'furniture' },

  // Discovery kiosks on covered promenade & Pop-Up alcove
  { id: 'int-kiosk-timeline', min: [-16.2, P, -0.4], max: [-14.8, P + 2.1, 0.8], tag: 'furniture' },
  { id: 'int-kiosk-doodles', min: [13.1, P, -0.4], max: [14.5, P + 2.1, 0.8], tag: 'furniture' },
  { id: 'int-kiosk-dino', min: [-12.4, P, -6.8], max: [-11.2, P + 2.1, -5.6], tag: 'furniture' },
  { id: 'int-kiosk-gemini', min: [-1.65, P, -1.45], max: [-0.35, P + 2.2, -0.15], tag: 'furniture' },
  { id: 'int-kiosk-android', min: [-33.1, P, -0.4], max: [-31.9, P + 2.1, 0.8], tag: 'furniture' },
];

/**
 * Top-level v2 Interiors Group for the Google Visitor Experience at Gradient Canopy.
 * Elevated cleanly on the +1.80m architectural podium (`PODIUM_ELEVATION`), hosting
 * 4 separate side-by-side storefronts (Google Store, Pop-Up Shop, The Huddle,
 * Café @ Mountain View + Elevated Patio) along `z = -4` with zero generic lobby.
 */
export const InteriorsGroup: React.FC = () => {
  const terrazzoMat = useMemo(() => createTerrazzoMaterial(18, 6), []);
  const oakMat = useMemo(() => createOakWoodMaterial(6, 1), []);

  useEffect(() => {
    registerColliders(INTERIOR_COLLIDERS);
    return () => {
      unregisterColliders(INTERIOR_COLLIDERS.map((c) => c.id));
    };
  }, []);

  return (
    <group name="interiors-group" position={[0, PODIUM_ELEVATION, 0]}>
      {/* ================================================================= */}
      {/* CONTINUOUS ELEVATED INTERIOR TERRAZZO FLOOR (x: -38..38, z: -24..-4) */}
      {/* ================================================================= */}
      <group name="interior-flooring">
        <mesh
          position={[0, LOCAL_FLOOR_Y, -14]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={terrazzoMat}
          receiveShadow
        >
          <planeGeometry args={[76, 20]} />
        </mesh>

        {/* Warm oak internal circulation runner linking all 4 storefronts along z = -11.5 */}
        <mesh
          position={[0, LOCAL_FLOOR_Y + 0.005, -11.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={oakMat}
          receiveShadow
        >
          <planeGeometry args={[72, 2.2]} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* INTERIOR PARTITION & BACK WALLS (leaving doors & passages open)   */}
      {/* ================================================================= */}
      <group name="interior-partition-walls">
        {/* Continuous north back wall separating public wing from private office core */}
        <mesh position={[0, LOCAL_FLOOR_Y + 2.6, -23.9]} castShadow receiveShadow>
          <boxGeometry args={[76, 5.2, 0.28]} />
          <meshStandardMaterial color="#f0ede6" roughness={0.65} />
        </mesh>

        {/* Google Store west enclosure wall */}
        <mesh position={[-37.9, LOCAL_FLOOR_Y + 2.6, -14]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 5.2, 20]} />
          <meshStandardMaterial color="#f0ede6" roughness={0.65} />
        </mesh>

        {/* Café east enclosure wall (north portion; south z=-10..-4 opens onto East Patio) */}
        <mesh position={[37.9, LOCAL_FLOOR_Y + 2.6, -17]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 5.2, 14]} />
          <meshStandardMaterial color="#f0ede6" roughness={0.65} />
        </mesh>

        {/* Storefront dividers at x = -14, x = -2, x = +14 (open 5m doorways at z = -14..-9) */}
        {[-14, -2, 14].map((dx) => (
          <group key={dx}>
            <mesh position={[dx, LOCAL_FLOOR_Y + 2.6, -19]} castShadow receiveShadow>
              <boxGeometry args={[0.26, 5.2, 10]} />
              <meshStandardMaterial color="#ede9e0" roughness={0.68} />
            </mesh>
            <mesh position={[dx, LOCAL_FLOOR_Y + 2.6, -6.5]} castShadow receiveShadow>
              <boxGeometry args={[0.26, 5.2, 5]} />
              <meshStandardMaterial color="#ede9e0" roughness={0.68} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Subtle Warm Architectural Interior Fill Lights */}
      <pointLight position={[-25, 5.4, -14]} intensity={14} distance={26} decay={2} color="#fff4e0" />
      <pointLight position={[-8, 5.2, -14]} intensity={10} distance={20} decay={2} color="#fff5e6" />
      <pointLight position={[6, 5.4, -14]} intensity={12} distance={24} decay={2} color="#f5f0e8" />
      <pointLight position={[26, 5.4, -14]} intensity={14} distance={26} decay={2} color="#ffefd4" />

      {/* v2 Storefront Modules */}
      <GoogleStoreZone />
      <CafeZone />
      <HuddleAndPopupZones />
      <MuralsDiscoveryAndEggs />
    </group>
  );
};

export default InteriorsGroup;
