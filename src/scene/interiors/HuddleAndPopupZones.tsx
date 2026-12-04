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

const FLOOR_Y = 0.04;

/**
 * The Huddle (north-center: x -18..14, z -30..-14)
 * + Pop-Up Shop (south-east alcove: x 14..30, z 10..22)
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
      {/* THE HUDDLE (x: -18..14, z: -30..-14)                              */}
      {/* ================================================================= */}
      <group name="the-huddle-zone">
        {/* Overhead zone sign facing south into the central lobby */}
        <group position={[-2, 4.4, -14.2]}>
          <mesh castShadow>
            <boxGeometry args={[4.4, 1.15, 0.14]} />
            <meshStandardMaterial color="#f5f3ee" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[4.1, 0.98]} />
            <meshStandardMaterial map={huddleSignTex} roughness={0.3} />
          </mesh>
        </group>

        {/* Warm Acoustic Timber-Slat Back Wall (north wall at z = -29.6) */}
        <group position={[-2, FLOOR_Y, -29.6]}>
          <mesh position={[0, 2.6, -0.12]} receiveShadow>
            <boxGeometry args={[30, 5.2, 0.16]} />
            <meshStandardMaterial color="#2a2d32" roughness={0.85} />
          </mesh>
          {/* Vertical oak acoustic slats */}
          {Array.from({ length: 42 }, (_, i) => {
            const sx = -14.4 + i * 0.7;
            return (
              <mesh key={i} position={[sx, 2.6, 0.02]} material={oakMat} castShadow receiveShadow>
                <boxGeometry args={[0.14, 5.1, 0.12]} />
              </mesh>
            );
          })}
        </group>

        {/* Low Oak Presentation Stage & Speaker Podium */}
        <group position={[-2, FLOOR_Y, -27.4]}>
          <mesh position={[0, 0.19, 0]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[11.2, 0.38, 3.8]} />
          </mesh>
          {/* Subtle front stage LED edge */}
          <mesh position={[0, 0.36, 1.91]}>
            <boxGeometry args={[10.8, 0.04, 0.02]} />
            <meshStandardMaterial
              color="#4285F4"
              emissive="#4285F4"
              emissiveIntensity={0.85}
            />
          </mesh>
          {/* Speaker Podium */}
          <group position={[3.6, 0.38, 0.9]}>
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
          position={[-2, FLOOR_Y + 2.65, -29.2]}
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
        {/* Front row oak bench + Clickable seat-huddle-front at [-2, 0.95, -21] */}
        <mesh position={[-2, FLOOR_Y + 0.24, -21]} material={oakMat} castShadow receiveShadow>
          <boxGeometry args={[5.8, 0.48, 0.72]} />
        </mesh>
        {huddleFrontSeat && (
          <ClickableSeat
            seat={huddleFrontSeat}
            position={[huddleFrontSeat.position[0], FLOOR_Y + 0.48, huddleFrontSeat.position[2]]}
          >
            <mesh position={[0, 0.05, 0]} castShadow>
              <boxGeometry args={[1.2, 0.1, 0.64]} />
              <meshStandardMaterial color="#4285F4" roughness={0.75} />
            </mesh>
          </ClickableSeat>
        )}

        {/* Tiered Oak Seating Platform + Clickable seat-huddle-tiered at [4, 1.35, -18.5] */}
        <group position={[4.4, FLOOR_Y, -18.5]}>
          {/* Lower tier step */}
          <mesh position={[0, 0.22, -0.7]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[6.4, 0.44, 1.1]} />
          </mesh>
          {/* Upper tier deck */}
          <mesh position={[0, 0.45, 0.2]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[6.4, 0.9, 1.4]} />
          </mesh>
        </group>
        {huddleTieredSeat && (
          <ClickableSeat
            seat={huddleTieredSeat}
            position={[huddleTieredSeat.position[0], FLOOR_Y + 0.9, huddleTieredSeat.position[2]]}
          >
            <mesh position={[0, 0.06, 0]} castShadow>
              <boxGeometry args={[1.35, 0.12, 0.68]} />
              <meshStandardMaterial color="#34A853" roughness={0.75} />
            </mesh>
          </ClickableSeat>
        )}

        {/* Modular colorful Google-accented poufs & west lounge benches */}
        {[
          { pos: [-7.5, FLOOR_Y, -21.2] as [number, number, number], color: '#EA4335' },
          { pos: [-9.2, FLOOR_Y, -19.4] as [number, number, number], color: '#FBBC04' },
          { pos: [-6.8, FLOOR_Y, -18.6] as [number, number, number], color: '#34A853' },
          { pos: [6.4, FLOOR_Y, -22.2] as [number, number, number], color: '#4285F4' },
          { pos: [8.2, FLOOR_Y, -20.8] as [number, number, number], color: '#FBBC04' },
        ].map((pouf, i) => (
          <mesh key={i} position={[pouf.pos[0], pouf.pos[1] + 0.24, pouf.pos[2]]} castShadow>
            <cylinderGeometry args={[0.42, 0.45, 0.48, 20]} />
            <meshStandardMaterial color={pouf.color} roughness={0.82} />
          </mesh>
        ))}
      </group>

      {/* ================================================================= */}
      {/* POP-UP SHOP (south-east alcove: x 14..30, z 10..22)               */}
      {/* ================================================================= */}
      <group name="popup-shop-zone">
        {/* Overhead Pop-Up Shop Sign facing west into Visitor Entrance */}
        <group position={[14.6, 4.1, 16]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh castShadow>
            <boxGeometry args={[4.4, 1.15, 0.14]} />
            <meshStandardMaterial color="#f5f3ee" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[4.1, 0.98]} />
            <meshStandardMaterial map={popupSignTex} roughness={0.3} />
          </mesh>
        </group>

        {/* Birch / Oak Pegboard Display Booths (north & south alcove walls) */}
        {[
          { pos: [24.2, FLOOR_Y, 10.8] as [number, number, number], rotY: 0 },
          { pos: [24.2, FLOOR_Y, 21.2] as [number, number, number], rotY: Math.PI },
        ].map((booth, bi) => (
          <group key={bi} position={booth.pos} rotation={[0, booth.rotY, 0]}>
            <mesh position={[0, 1.35, 0]} material={oakMat} castShadow receiveShadow>
              <boxGeometry args={[7.2, 2.7, 0.24]} />
            </mesh>
            {/* Floating maker shelves */}
            {[0.85, 1.55, 2.2].map((sy) => (
              <mesh key={sy} position={[0, sy, 0.28]} material={oakMat} castShadow>
                <boxGeometry args={[6.6, 0.07, 0.36]} />
              </mesh>
            ))}
            {/* Colorful hand-thrown ceramics & art prints */}
            {[-2.4, -1.2, 0, 1.2, 2.4].map((cx, ci) => (
              <group key={ci} position={[cx, 0.92, 0.28]}>
                <mesh position={[0, 0.14, 0]} castShadow>
                  <cylinderGeometry args={[0.09, 0.13, 0.28, 14]} />
                  <meshStandardMaterial
                    color={['#EA4335', '#4285F4', '#FBBC04', '#34A853', '#d97b48'][(ci + bi) % 5]}
                    roughness={0.35}
                  />
                </mesh>
                {/* Framed Bay Area art print on upper shelf */}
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
          position={[23.6, FLOOR_Y, 16]}
          highlightRadius={1.6}
        >
          <mesh position={[0, 0.45, 0]} material={oakMat} castShadow receiveShadow>
            <boxGeometry args={[3.2, 0.9, 1.5]} />
          </mesh>
          {/* Ceramic bowls, botanical candles, and potted indoor plants */}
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
          {/* Potted plant on island corner */}
          <group position={[-1.15, 0.9, 0.35]}>
            <mesh position={[0, 0.14, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.12, 0.28, 14]} />
              <meshStandardMaterial color="#d48c6a" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.42, 0]} castShadow>
              <dodecahedronGeometry args={[0.26, 0]} />
              <meshStandardMaterial color="#4b6342" roughness={0.85} />
            </mesh>
          </group>
          {/* Clickable Tabletop Maker Info Sign */}
          <group position={[1.25, 1.18, -0.35]} rotation={[0, -Math.PI / 2, 0]}>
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

        {/* Decorative Overhead Maker Pennant String */}
        <group position={[23.6, 3.6, 16]}>
          {Array.from({ length: 7 }, (_, i) => (
            <mesh
              key={i}
              position={[-2.7 + i * 0.9, 0, 0]}
              rotation={[0, 0, Math.PI]}
            >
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
