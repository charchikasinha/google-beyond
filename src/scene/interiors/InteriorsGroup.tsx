import React, { useEffect, useMemo } from 'react';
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

const FLOOR_Y = 0.04;

/**
 * Interior AABB colliders strictly aligned with interior partitions, display tables,
 * espresso counter, stage, and kiosks—leaving wide walkable doorways, all teleport
 * points, and all SEAT_POINTS completely unobstructed.
 */
const INTERIOR_COLLIDERS: ColliderBox[] = [
  // Interior partition walls (leaving wide 6m–10m doorways)
  { id: 'int-wall-store-north', min: [-32, 0, -14.1], max: [-18, 5.5, -13.7], tag: 'wall' },
  { id: 'int-wall-cafe-north', min: [14, 0, -14.1], max: [30, 5.5, -13.7], tag: 'wall' },
  { id: 'int-wall-huddle-west', min: [-18.1, 0, -30], max: [-17.7, 5.5, -14], tag: 'wall' },
  { id: 'int-wall-huddle-north', min: [-18, 0, -30], max: [14, 5.5, -29.3], tag: 'wall' },
  { id: 'int-wall-huddle-east', min: [13.7, 0, -30], max: [14.1, 5.5, -17.5], tag: 'wall' },
  { id: 'int-wall-popup-east', min: [29.7, 0, 10], max: [30.1, 5.5, 22], tag: 'wall' },
  { id: 'int-wall-lobby-mural', min: [-14, 0, 11.3], max: [-9, 4.5, 11.7], tag: 'wall' },

  // Google Store fixtures
  { id: 'int-store-spine', min: [-31.0, 0, -11.5], max: [-28.2, 3.5, 9.5], tag: 'furniture' },
  { id: 'int-store-checkout', min: [-18.7, 0, -12.7], max: [-12.3, 1.3, -11.3], tag: 'furniture' },
  { id: 'int-store-table-pixel', min: [-21.2, 0, 3.3], max: [-18.8, 1.4, 4.7], tag: 'furniture' },
  { id: 'int-store-table-watch', min: [-21.2, 0, -2.7], max: [-18.8, 1.4, -1.3], tag: 'furniture' },
  { id: 'int-store-table-buds', min: [-21.2, 0, -8.7], max: [-18.8, 1.4, -7.3], tag: 'furniture' },
  { id: 'int-store-pedestal-nest', min: [-27.1, 0, -7.1], max: [-25.9, 1.5, -5.9], tag: 'furniture' },
  { id: 'int-store-pedestal-hub', min: [-27.1, 0, -0.1], max: [-25.9, 1.5, 1.1], tag: 'furniture' },
  { id: 'int-store-merch-rack', min: [-27.4, 0, 6.4], max: [-25.6, 2.0, 7.6], tag: 'furniture' },

  // Café @ Mountain View espresso bar & backsplash
  { id: 'int-cafe-counter', min: [23.9, 0, -10.6], max: [25.3, 1.6, 0.2], tag: 'furniture' },
  { id: 'int-cafe-backsplash', min: [28.2, 0, -11.0], max: [28.7, 4.4, 0.6], tag: 'wall' },

  // The Huddle stage
  { id: 'int-huddle-stage', min: [-7.7, 0, -29.3], max: [3.7, 0.8, -25.5], tag: 'furniture' },

  // Pop-Up Shop central island & booths
  { id: 'int-popup-island', min: [21.9, 0, 15.2], max: [25.3, 1.4, 16.8], tag: 'furniture' },
  { id: 'int-popup-booth-n', min: [20.5, 0, 10.4], max: [27.9, 2.8, 11.3], tag: 'furniture' },
  { id: 'int-popup-booth-s', min: [20.5, 0, 20.7], max: [27.9, 2.8, 21.6], tag: 'furniture' },

  // Discovery kiosks in central lobby
  { id: 'int-kiosk-timeline', min: [-7.1, 0, 13.9], max: [-5.7, 2.1, 15.1], tag: 'furniture' },
  { id: 'int-kiosk-doodles', min: [5.7, 0, 13.9], max: [7.1, 2.1, 15.1], tag: 'furniture' },
  { id: 'int-kiosk-dino', min: [-7.0, 0, 4.6], max: [-5.8, 2.1, 5.8], tag: 'furniture' },
  { id: 'int-kiosk-gemini', min: [-0.65, 0, 6.15], max: [0.65, 2.2, 7.45], tag: 'furniture' },
  { id: 'int-kiosk-android', min: [5.8, 0, 4.6], max: [7.0, 2.1, 5.8], tag: 'furniture' },
];

/**
 * Top-level Interiors Group for the Google Visitor Experience at Gradient Canopy.
 * Composes seamless terrazzo/oak flooring, architectural partition walls,
 * Google Store, Café @ Mountain View + Outdoor Patio, The Huddle, Pop-Up Shop,
 * 4 indoor Artist-in-Residence murals, 5 Google Discovery kiosks, and 3 Easter eggs.
 */
export const InteriorsGroup: React.FC = () => {
  const terrazzoMat = useMemo(() => createTerrazzoMaterial(14, 10), []);
  const oakMat = useMemo(() => createOakWoodMaterial(3, 1), []);

  useEffect(() => {
    registerColliders(INTERIOR_COLLIDERS);
    return () => {
      unregisterColliders(INTERIOR_COLLIDERS.map((c) => c.id));
    };
  }, []);

  return (
    <group name="interiors-group">
      {/* ================================================================= */}
      {/* SEAMLESS CONTINUOUS INTERIOR TERRAZZO FLOORING (non-overlapping)  */}
      {/* ================================================================= */}
      <group name="interior-flooring">
        {/* The Huddle footprint (x: -18..14, z: -30..-14) */}
        <mesh
          position={[-2, FLOOR_Y, -22]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={terrazzoMat}
          receiveShadow
        >
          <planeGeometry args={[32, 16]} />
        </mesh>

        {/* Main central strip: Google Store + Central Atrium + Café (x: -32..30, z: -14..10) */}
        <mesh
          position={[-1, FLOOR_Y, -2]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={terrazzoMat}
          receiveShadow
        >
          <planeGeometry args={[62, 24]} />
        </mesh>

        {/* Google Store south extension (x: -32..-14, z: 10..12) */}
        <mesh
          position={[-23, FLOOR_Y, 11]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={terrazzoMat}
          receiveShadow
        >
          <planeGeometry args={[18, 2]} />
        </mesh>

        {/* Visitor Entrance Lobby + Pop-Up Shop (x: -14..30, z: 10..22) */}
        <mesh
          position={[8, FLOOR_Y, 16]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={terrazzoMat}
          receiveShadow
        >
          <planeGeometry args={[44, 12]} />
        </mesh>

        {/* Warm Oak Wayfinding Floor Inlays connecting Entrance to every zone */}
        <mesh position={[0, FLOOR_Y + 0.005, 3]} rotation={[-Math.PI / 2, 0, 0]} material={oakMat} receiveShadow>
          <planeGeometry args={[2.6, 34]} />
        </mesh>
        <mesh position={[0, FLOOR_Y + 0.005, 1.2]} rotation={[-Math.PI / 2, 0, 0]} material={oakMat} receiveShadow>
          <planeGeometry args={[18, 2.2]} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* ARCHITECTURAL INTERIOR PARTITION WALLS (wide walkable doorways)   */}
      {/* ================================================================= */}
      <group name="interior-partition-walls">
        {/* Google Store north wall */}
        <mesh position={[-25, FLOOR_Y + 2.6, -13.9]} castShadow receiveShadow>
          <boxGeometry args={[14, 5.2, 0.28]} />
          <meshStandardMaterial color="#f0ede6" roughness={0.65} />
        </mesh>

        {/* Café north feature wall (hosts Farm to Table Roadtrip mural) */}
        <mesh position={[22, FLOOR_Y + 2.6, -13.9]} castShadow receiveShadow>
          <boxGeometry args={[16, 5.2, 0.28]} />
          <meshStandardMaterial color="#f0ede6" roughness={0.65} />
        </mesh>

        {/* The Huddle west acoustic backing wall (hosts The Optimist mural) */}
        <mesh position={[-17.9, FLOOR_Y + 2.6, -22]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 5.2, 16]} />
          <meshStandardMaterial color="#ede9e0" roughness={0.7} />
        </mesh>

        {/* The Huddle partial east wall (leaves wide open walkway to Café/atrium) */}
        <mesh position={[13.9, FLOOR_Y + 2.6, -23.8]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 5.2, 12.4]} />
          <meshStandardMaterial color="#ede9e0" roughness={0.7} />
        </mesh>

        {/* Pop-Up Shop east gallery wall (hosts Bay Area Woven Abstractions mural) */}
        <mesh position={[29.9, FLOOR_Y + 2.6, 16]} castShadow receiveShadow>
          <boxGeometry args={[0.28, 5.2, 12]} />
          <meshStandardMaterial color="#f2efe8" roughness={0.65} />
        </mesh>

        {/* Lobby / Store threshold feature wall (hosts Regional Stories mural) */}
        <mesh position={[-11.5, FLOOR_Y + 2.2, 11.5]} castShadow receiveShadow>
          <boxGeometry args={[5.0, 4.4, 0.28]} />
          <meshStandardMaterial color="#f0ede6" roughness={0.65} />
        </mesh>
      </group>

      {/* Subtle Warm Architectural Interior Fill Lights */}
      <pointLight position={[-20, 5.6, -1]} intensity={14} distance={28} decay={2} color="#fff4e0" />
      <pointLight position={[20, 5.6, -3]} intensity={14} distance={28} decay={2} color="#ffefd4" />
      <pointLight position={[-2, 5.8, -22]} intensity={12} distance={26} decay={2} color="#f5f0e8" />
      <pointLight position={[23, 5.2, 16]} intensity={10} distance={20} decay={2} color="#fff5e6" />
      <pointLight position={[0, 6.0, 10]} intensity={12} distance={24} decay={2} color="#fffaf0" />

      {/* Zone Modules */}
      <GoogleStoreZone />
      <CafeZone />
      <HuddleAndPopupZones />
      <MuralsDiscoveryAndEggs />
    </group>
  );
};

export default InteriorsGroup;
