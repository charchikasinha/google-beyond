import React, { useMemo } from 'react';
import * as THREE from 'three';
import { createOakWoodMaterial } from '../../materials/materials';
import { SEAT_POINTS } from '../../config/worldLayout';
import {
  HUDDLE_STAGE_TARGET,
  POPUP_SHOP_TARGET,
  getHuddleScreenTexture,
  getSignTexture,
} from './interiorData';
import { ClickableSeat, InteractiveTrigger } from './InteractiveTrigger';

const LOCAL_FLOOR_Y = 0.015;

/**
 * v2 The Huddle (center-right storefront: x -2..+14, z -24..-4, door x = +6, z = -4)
 * + v2 Pop-Up Shop (center-left storefront: x -14..-2, z -24..-4, door x = -8, z = -4)
 * Rendered in local podium coordinates (parent group sits at Y = PODIUM_ELEVATION = 1.8m).
 */
export const HuddleAndPopupZones: React.FC = () => {
  const oakMat = useMemo(() => createOakWoodMaterial(2, 2), []);
  const huddleScreenTex = useMemo(() => getHuddleScreenTexture(), []);
  const huddleSignTex = useMemo(
    () => getSignTexture('huddle-sign', 'The Huddle', 'Community Events & Workshops', '#4285F4'),
    []
  );
  const popupSignTex = useMemo(
    () =>
      getSignTexture(
        'popup-sign',
        'Pop-Up Shop',
        'MOMENT by San José Made · Local Artisans',
        '#EA4335'
      ),
    []
  );

  const huddleFrontSeat = SEAT_POINTS.find((s) => s.id === 'seat-huddle-front');
  const huddleTieredSeat = SEAT_POINTS.find((s) => s.id === 'seat-huddle-tiered');

  return (
    <group name="huddle-and-popup-zones">
      {/* ================================================================= */}
      {/* THE HUDDLE (x: -2..+14, z: -24..-4, door at x = +6, z = -4)       */}
      {/* ================================================================= */}
      <group name="the-huddle-zone">
        {/* Interior overhead sign just inside front door */}
        <group position={[6, 4.3, -4.6]}>
          <mesh castShadow>
            <boxGeometry args={[4.4, 1.15, 0.14]} />
            <meshStandardMaterial color="#f5f3ee" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[4.1, 0.98]} />
            <meshStandardMaterial map={huddleSignTex} roughness={0.3} />
          </mesh>
        </group>

        {/* Warm Acoustic Timber-Slat Back Wall (north wall at z = -23.6) */}
        <group position={[6, LOCAL_FLOOR_Y, -23.6]}>
          <mesh position={[0, 2.6, -0.12]} receiveShadow>
            <boxGeometry args={[15.4, 5.2, 0.16]} />
            <meshStandardMaterial color="#2a2d32" roughness={0.85} />
          </mesh>
          {Array.from({ length: 24 }, (_, i) => {
            const sx = -7.2 + i * 0.63;
            return (
              <mesh key={i} position={[sx, 2.6, 0.02]} material={oakMat} castShadow receiveShadow>
                <boxGeometry args={[0.14, 5.1, 0.12]} />
              </mesh>
            );
          })}
        </group>

        {/* Low Oak Presentation Stage & Speaker Podium */}
        <group position={[6, LOCAL_FLOOR_Y, -21.4]}>
          <mesh position={[0, 0.19, 0]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[10.4, 0.38, 3.6]} />
          </mesh>
          <mesh position={[0, 0.36, 1.81]}>
            <boxGeometry args={[10.0, 0.04, 0.02]} />
            <meshStandardMaterial
              color="#4285F4"
              emissive="#4285F4"
              emissiveIntensity={0.85}
            />
          </mesh>
          {/* Speaker Podium */}
          <group position={[3.6, 0.38, 0.85]}>
            <mesh position={[0, 0.56, 0]} material={oakMat} castShadow>
              <boxGeometry args={[0.72, 1.12, 0.54]} />
            </mesh>
            <mesh position={[0, 1.16, 0.04]} rotation={[0.25, 0, 0]} material={oakMat}>
              <boxGeometry args={[0.82, 0.05, 0.62]} />
            </mesh>
          </group>
        </group>

        {/* Large Glowing Interactive 4K LED Presentation Screen */}
        <InteractiveTrigger
          target={HUDDLE_STAGE_TARGET}
          position={[6, LOCAL_FLOOR_Y + 2.65, -23.2]}
          showRing={false}
        >
          <mesh castShadow>
            <boxGeometry args={[5.8, 3.05, 0.14]} />
            <meshStandardMaterial color="#181b20" roughness={0.35} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[5.55, 2.82]} />
            <meshStandardMaterial
              map={huddleScreenTex}
              emissive="#ffffff"
              emissiveMap={huddleScreenTex}
              emissiveIntensity={0.55}
              roughness={0.2}
            />
          </mesh>
        </InteractiveTrigger>

        {/* Flexible Modular Audience Seating */}
        {/* Front row oak bench + Clickable seat-huddle-front at [6, P+0.95, -14] */}
        <mesh position={[6, LOCAL_FLOOR_Y + 0.24, -14]} material={oakMat} castShadow receiveShadow>
          <boxGeometry args={[5.2, 0.48, 0.72]} />
        </mesh>
        {huddleFrontSeat && (
          <ClickableSeat
            seat={huddleFrontSeat}
            position={[huddleFrontSeat.position[0], LOCAL_FLOOR_Y + 0.48, huddleFrontSeat.position[2]]}
          >
            <mesh position={[0, 0.05, 0]} castShadow>
              <boxGeometry args={[1.2, 0.1, 0.64]} />
              <meshStandardMaterial color="#4285F4" roughness={0.75} />
            </mesh>
          </ClickableSeat>
        )}

        {/* Tiered Oak Seating Platform + Clickable seat-huddle-tiered at [9, P+1.35, -11.5] */}
        <group position={[9.4, LOCAL_FLOOR_Y, -11.5]}>
          <mesh position={[0, 0.22, -0.7]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[4.6, 0.44, 1.0]} />
          </mesh>
          <mesh position={[0, 0.45, 0.2]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[4.6, 0.9, 1.3]} />
          </mesh>
        </group>
        {huddleTieredSeat && (
          <ClickableSeat
            seat={huddleTieredSeat}
            position={[huddleTieredSeat.position[0], LOCAL_FLOOR_Y + 0.9, huddleTieredSeat.position[2]]}
          >
            <mesh position={[0, 0.06, 0]} castShadow>
              <boxGeometry args={[1.35, 0.12, 0.68]} />
              <meshStandardMaterial color="#34A853" roughness={0.75} />
            </mesh>
          </ClickableSeat>
        )}

        {/* Modular colorful Google-accented poufs */}
        {[
          { pos: [1.2, LOCAL_FLOOR_Y, -15.2] as [number, number, number], color: '#EA4335' },
          { pos: [0.2, LOCAL_FLOOR_Y, -13.2] as [number, number, number], color: '#FBBC04' },
          { pos: [2.2, LOCAL_FLOOR_Y, -12.0] as [number, number, number], color: '#34A853' },
          { pos: [11.2, LOCAL_FLOOR_Y, -16.2] as [number, number, number], color: '#4285F4' },
          { pos: [12.0, LOCAL_FLOOR_Y, -14.2] as [number, number, number], color: '#FBBC04' },
        ].map((pouf, i) => (
          <mesh key={i} position={[pouf.pos[0], pouf.pos[1] + 0.24, pouf.pos[2]]} castShadow>
            <cylinderGeometry args={[0.42, 0.45, 0.48, 20]} />
            <meshStandardMaterial color={pouf.color} roughness={0.82} />
          </mesh>
        ))}
      </group>

      {/* ================================================================= */}
      {/* POP-UP SHOP (x: -14..-2, z: -24..-4, door at x = -8, z = -4)      */}
      {/* ================================================================= */}
      <group name="popup-shop-zone">
        {/* Interior Overhead Pop-Up Shop Sign just inside front door */}
        <group position={[-8, 4.3, -4.6]}>
          <mesh castShadow>
            <boxGeometry args={[4.2, 1.15, 0.14]} />
            <meshStandardMaterial color="#f5f3ee" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[3.9, 0.98]} />
            <meshStandardMaterial map={popupSignTex} roughness={0.3} />
          </mesh>
        </group>

        {/* Birch / Oak Pegboard Display Booths (west wall & east-north wall) */}
        {[
          { pos: [-13.2, LOCAL_FLOOR_Y, -18.2] as [number, number, number], rotY: Math.PI / 2 },
          { pos: [-2.8, LOCAL_FLOOR_Y, -18.2] as [number, number, number], rotY: -Math.PI / 2 },
        ].map((booth, bi) => (
          <group key={bi} position={booth.pos} rotation={[0, booth.rotY, 0]}>
            <mesh position={[0, 1.35, 0]} material={oakMat} castShadow receiveShadow>
              <boxGeometry args={[7.2, 2.7, 0.24]} />
            </mesh>
            {[0.85, 1.55, 2.2].map((sy) => (
              <mesh key={sy} position={[0, sy, 0.28]} material={oakMat} castShadow>
                <boxGeometry args={[6.6, 0.07, 0.36]} />
              </mesh>
            ))}
            {[-2.4, -1.2, 0, 1.2, 2.4].map((cx, ci) => (
              <group key={ci} position={[cx, 0.92, 0.28]}>
                <mesh position={[0, 0.14, 0]} castShadow>
                  <cylinderGeometry args={[0.09, 0.13, 0.28, 14]} />
                  <meshStandardMaterial
                    color={['#EA4335', '#4285F4', '#FBBC04', '#34A853', '#d97b48'][(ci + bi) % 5]}
                    roughness={0.35}
                  />
                </mesh>
                <mesh position={[0, 0.92, -0.06]} castShadow>
                  <boxGeometry args={[0.56, 0.44, 0.04]} />
                  <meshStandardMaterial color="#f5f3ee" roughness={0.5} />
                </mesh>
                <mesh position={[0, 0.92, -0.03]}>
                  <planeGeometry args={[0.46, 0.34]} />
                  <meshStandardMaterial
                    color={['#4f7759', '#e0b15c', '#3d5a80', '#d66c4c', '#8fa394'][(ci + bi * 2) % 5]}
                    roughness={0.6}
                  />
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Central Artisan Showcase Island Table + Clickable Info Signage */}
        <InteractiveTrigger
          target={POPUP_SHOP_TARGET}
          position={[-8, LOCAL_FLOOR_Y, -15.8]}
          highlightRadius={1.6}
        >
          <mesh position={[0, 0.45, 0]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[3.4, 0.9, 1.5]} />
          </mesh>
          {[
            { x: -1.0, z: -0.25, r: 0.14, h: 0.24, c: '#d97b48' },
            { x: -0.5, z: 0.28, r: 0.11, h: 0.16, c: '#4285F4' },
            { x: 0.2, z: -0.2, r: 0.13, h: 0.28, c: '#FBBC04' },
            { x: 0.95, z: 0.2, r: 0.15, h: 0.2, c: '#34A853' },
          ].map((item, idx) => (
            <mesh key={idx} position={[item.x, 0.9 + item.h / 2, item.z]} castShadow>
              <cylinderGeometry args={[item.r * 0.8, item.r, item.h, 16]} />
              <meshStandardMaterial color={item.c} roughness={0.35} />
            </mesh>
          ))}
          <group position={[-1.2, 0.9, 0.35]}>
            <mesh position={[0, 0.14, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.12, 0.28, 14]} />
              <meshStandardMaterial color="#d48c6a" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.42, 0]} castShadow>
              <dodecahedronGeometry args={[0.26, 0]} />
              <meshStandardMaterial color="#4b6342" roughness={0.85} />
            </mesh>
          </group>
          <group position={[1.1, 1.18, 0.35]}>
            <mesh castShadow>
              <boxGeometry args={[0.72, 0.48, 0.04]} />
              <meshStandardMaterial color="#202124" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, 0.025]}>
              <planeGeometry args={[0.66, 0.42]} />
              <meshStandardMaterial map={popupSignTex} roughness={0.3} />
            </mesh>
          </group>
        </InteractiveTrigger>

        {/* Overhead Maker Pennant String */}
        <group position={[-8, 3.6, -15.8]}>
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[-2.7 + i * 0.9, 0, 0]} rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.22, 0.38, 3]} />
              <meshStandardMaterial
                color={['#4285F4', '#EA4335', '#FBBC04', '#34A853'][i % 4]}
                roughness={0.7}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};
